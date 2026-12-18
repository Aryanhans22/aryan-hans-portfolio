import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_PORTFOLIO_DATA } from '../data/defaultPortfolio';
import {
  StoredCredentials,
  resetCredentialsToDefault,
  updateAdminCredentials,
  verifyAdminLogin,
  verifyServerToken,
} from '../services/authService';
import {
  AdminSession,
  StorageBackendKind,
  cmsApi,
  sanitizePortfolioData,
  storageService,
} from '../services/storageService';
import { MediaAsset, MediaCategory, PortfolioData } from '../types/portfolio';
import {
  formatBytes,
  generateId,
  optimizeImageForStorage,
  readFileAsDataUrl,
} from '../utils/fileUtils';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'unsynced' | 'auth-required' | 'error';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

interface PortfolioContextValue {
  data: PortfolioData;
  toasts: ToastMessage[];
  adminSession: AdminSession | null;
  storageBackend: StorageBackendKind;
  syncStatus: SyncStatus;
  lastSyncError: string | null;
  updatePortfolio: (
    updater: (prev: PortfolioData) => PortfolioData,
    logEntry?: { module: string; action: string },
  ) => boolean;
  uploadMediaFile: (
    file: File,
    category: MediaCategory,
    replaceAssetId?: string,
  ) => Promise<MediaAsset | null>;
  uploadResumeFile: (file: File) => Promise<boolean>;
  deleteMediaAsset: (asset: MediaAsset) => Promise<void>;
  syncToCloud: () => Promise<boolean>;
  resetToDefault: () => void;
  importConfiguration: (rawJson: string) => { ok: boolean; error?: string };
  resolveMediaUrl: (mediaId: string, fallbackUrl?: string) => string;
  resolveMediaAsset: (mediaId: string) => MediaAsset | undefined;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  loginAdmin: (
    email: string,
    password: string,
    remember: boolean,
  ) => Promise<{ ok: boolean; error?: string; lockedSeconds?: number }>;
  changeAdminCredentials: (params: {
    currentPassword: string;
    newEmail: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string; savedCreds?: StoredCredentials }>;
  resetAdminCredentials: () => void;
  logoutAdmin: () => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PortfolioData>(() => storageService.loadPortfolio());
  const dataRef = useRef<PortfolioData>(data);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() =>
    storageService.loadAdminSession(),
  );
  const adminSessionRef = useRef<AdminSession | null>(adminSession);

  const [storageBackend, setStorageBackend] = useState<StorageBackendKind>('indexeddb');
  const storageBackendRef = useRef<StorageBackendKind>('indexeddb');

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);

  const syncQueueRef = useRef<Promise<boolean>>(Promise.resolve(true));

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    adminSessionRef.current = adminSession;
  }, [adminSession]);

  useEffect(() => {
    storageBackendRef.current = storageBackend;
  }, [storageBackend]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast],
  );

  const queueCloudSave = useCallback(
    (snapshot: PortfolioData, explicitToken?: string): Promise<boolean> => {
      syncQueueRef.current = syncQueueRef.current.then(async () => {
        const token = explicitToken || adminSessionRef.current?.apiToken;
        if (!token) {
          await storageService.setPendingSyncFlag(true);
          if (storageBackendRef.current !== 'indexeddb') {
            setSyncStatus('auth-required');
            setLastSyncError('Re-authenticate in /admin to publish saved edits to live cloud.');
          }
          return false;
        }

        setSyncStatus('syncing');
        setLastSyncError(null);

        const res = await cmsApi.savePortfolio(snapshot, token);
        if (!res.reachable) {
          setStorageBackend('indexeddb');
          setSyncStatus('idle');
          return true;
        }

        if (res.unauthorized) {
          await storageService.setPendingSyncFlag(true);
          setSyncStatus('auth-required');
          setLastSyncError(res.error || 'Admin cloud session expired. Sign in again to publish.');
          addToast({
            type: 'warning',
            title: 'Cloud Session Expired',
            description: 'Changes saved locally in IndexedDB. Sign in again to sync to live Netlify Blobs.',
          });
          return false;
        }

        if (!res.ok) {
          await storageService.setPendingSyncFlag(true);
          setSyncStatus('error');
          setLastSyncError(res.error || 'Failed to sync changes to cloud.');
          addToast({
            type: 'error',
            title: 'Cloud Sync Failed',
            description: res.error || 'Saved locally in IndexedDB. Retry cloud sync from the header.',
          });
          return false;
        }

        if (res.storage) {
          setStorageBackend(res.storage);
        }
        await storageService.setPendingSyncFlag(false);
        setSyncStatus('synced');
        setLastSyncError(null);

        // If inline `data:` images/PDFs were promoted to `/api/media/` URLs, update local state & cache
        if (res.data && dataRef.current.lastSavedAt === snapshot.lastSavedAt) {
          dataRef.current = res.data;
          setData(res.data);
          void storageService.saveLocalPortfolioAsync(res.data);
        }
        return true;
      });
      return syncQueueRef.current;
    },
    [addToast],
  );

  // Hydrate from IndexedDB first, then fetch latest cloud portfolio from Netlify Blobs / server API
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      const [localData, pendingSync] = await Promise.all([
        storageService.loadLocalPortfolioAsync(),
        storageService.getPendingSyncFlag(),
      ]);

      if (!cancelled && localData) {
        dataRef.current = localData;
        setData(localData);
      }

      const remote = await cmsApi.fetchPortfolio();
      if (cancelled) return;

      if (!remote.reachable) {
        setStorageBackend('indexeddb');
        setSyncStatus('idle');
        return;
      }

      const backend = remote.storage || 'netlify-blobs';
      setStorageBackend(backend);

      if (remote.hasData && remote.data) {
        if (!pendingSync) {
          dataRef.current = remote.data;
          setData(remote.data);
          await storageService.saveLocalPortfolioAsync(remote.data);
          setSyncStatus('synced');
        } else {
          setSyncStatus(adminSessionRef.current?.apiToken ? 'unsynced' : 'auth-required');
        }
      } else if (localData) {
        await storageService.setPendingSyncFlag(true);
        setSyncStatus(adminSessionRef.current?.apiToken ? 'unsynced' : 'auth-required');
      } else {
        setSyncStatus('synced');
      }

      // Verify existing admin token with backend if already signed in
      const currentSession = adminSessionRef.current;
      if (currentSession?.authenticated) {
        if (!currentSession.apiToken) {
          setSyncStatus('auth-required');
        } else {
          const check = await verifyServerToken(currentSession.apiToken);
          if (!cancelled && check.reachable && !check.valid) {
            const cleaned: AdminSession = {
              ...currentSession,
              apiToken: undefined,
              tokenExpiresAt: undefined,
            };
            storageService.saveAdminSession(cleaned);
            adminSessionRef.current = cleaned;
            setAdminSession(cleaned);
            setSyncStatus('auth-required');
          }
        }
      }
    };

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync across browser tabs when storage updates
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'aryan_hans_portfolio_data_v4' && e.newValue) {
        void storageService.loadLocalPortfolioAsync().then((loaded) => {
          if (loaded) {
            dataRef.current = loaded;
            setData(loaded);
          }
        });
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Sync Theme CSS variables + SEO metadata dynamically whenever `data.theme` or `data.seo` updates
  useEffect(() => {
    const root = document.documentElement;
    const { theme, seo } = data;

    const isLight = theme.mode === 'light';
    const bgPrimary = isLight && theme.primaryBg === '#070605' ? '#f6f1e7' : theme.primaryBg;
    const bgSecondary = isLight && theme.secondaryBg === '#15110c' ? '#efe6d4' : theme.secondaryBg;
    const textPrimary = isLight && theme.textColor === '#f6f1e7' ? '#0d0b09' : theme.textColor;
    const textSecondary =
      isLight && theme.secondaryTextColor === '#a39b8f' ? '#6b6358' : theme.secondaryTextColor;
    const glassBg = isLight
      ? `rgba(255, 250, 240, ${Math.max(0.65, Math.min(0.92, theme.glassOpacity * 12))})`
      : `rgba(21, 17, 12, 0.72)`;
    const glassBorder = isLight ? 'rgba(13, 11, 9, 0.12)' : 'rgba(229, 162, 32, 0.16)';

    root.style.setProperty('--bg-primary', bgPrimary);
    root.style.setProperty('--bg-secondary', bgSecondary);
    root.style.setProperty('--accent-primary', theme.primaryAccent);
    root.style.setProperty('--accent-secondary', theme.secondaryAccent);
    root.style.setProperty('--text-primary', textPrimary);
    root.style.setProperty('--text-secondary', textSecondary);
    root.style.setProperty('--glass-bg', glassBg);
    root.style.setProperty('--glass-border', glassBorder);
    root.style.setProperty('--glass-blur', `${theme.blurIntensity}px`);
    root.style.setProperty('--card-radius', `${theme.borderRadius}px`);

    root.classList.toggle('dark', !isLight);
    root.classList.toggle('light', isLight);

    if (seo.pageTitle) {
      document.title = seo.pageTitle;
    }

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && seo.metaDescription) {
      metaDesc.setAttribute('content', seo.metaDescription);
    }

    const faviconEl = document.getElementById('dynamic-favicon') as HTMLLinkElement | null;
    if (faviconEl && seo.faviconUrl) {
      faviconEl.href = seo.faviconUrl;
    }
  }, [data]);

  const updatePortfolio = useCallback(
    (
      updater: (prev: PortfolioData) => PortfolioData,
      logEntry?: { module: string; action: string },
    ): boolean => {
      const prev = dataRef.current;
      const nextBase = updater(prev);
      const now = new Date().toISOString();
      const nextChanges = logEntry
        ? [
            {
              id: generateId('chg'),
              module: logEntry.module,
              action: logEntry.action,
              timestamp: now,
            },
            ...(nextBase.recentChanges || []),
          ].slice(0, 25)
        : nextBase.recentChanges;

      const next: PortfolioData = {
        ...nextBase,
        lastSavedAt: now,
        recentChanges: nextChanges,
      };

      dataRef.current = next;
      setData(next);

      void storageService.saveLocalPortfolioAsync(next).then((res) => {
        if (!res.ok && res.error) {
          addToast({
            type: 'error',
            title: 'Local Storage Error',
            description: res.error,
          });
        }
      });

      if (adminSessionRef.current?.authenticated) {
        void queueCloudSave(next);
      }

      return true;
    },
    [addToast, queueCloudSave],
  );

  const uploadMediaFile = useCallback(
    async (
      file: File,
      category: MediaCategory,
      replaceAssetId?: string,
    ): Promise<MediaAsset | null> => {
      const prepared = await optimizeImageForStorage(file);
      const targetId = replaceAssetId || generateId('media');
      const token = adminSessionRef.current?.apiToken;

      let finalUrl = '';

      if (token) {
        const uploaded = await cmsApi.uploadMedia(
          prepared.blob,
          prepared.fileName,
          token,
          targetId,
        );
        if (uploaded.reachable) {
          if (uploaded.ok && uploaded.url) {
            finalUrl = uploaded.url;
          } else if (uploaded.unauthorized) {
            setSyncStatus('auth-required');
            addToast({
              type: 'warning',
              title: 'Cloud Session Expired',
              description: 'Saved image to IndexedDB locally. Sign in again to publish it live.',
            });
          } else {
            addToast({
              type: 'error',
              title: 'Cloud Upload Failed',
              description: uploaded.error || 'Could not upload media asset.',
            });
            return null;
          }
        }
      }

      if (!finalUrl) {
        finalUrl = await readFileAsDataUrl(prepared.blob);
      }

      const now = new Date().toISOString();
      const existing = replaceAssetId
        ? dataRef.current.media.find((m) => m.id === replaceAssetId)
        : undefined;

      const asset: MediaAsset = existing
        ? {
            ...existing,
            name: prepared.fileName,
            url: finalUrl,
            alt: existing.alt || prepared.fileName,
          }
        : {
            id: targetId,
            name: prepared.fileName,
            url: finalUrl,
            category,
            alt: prepared.fileName,
            createdAt: now,
          };

      updatePortfolio(
        (prev) => ({
          ...prev,
          media: replaceAssetId
            ? prev.media.map((m) => (m.id === replaceAssetId ? asset : m))
            : [asset, ...prev.media],
        }),
        {
          module: 'Media Library',
          action: `${replaceAssetId ? 'Replaced' : 'Uploaded'} "${prepared.fileName}"`,
        },
      );

      return asset;
    },
    [addToast, updatePortfolio],
  );

  const uploadResumeFile = useCallback(
    async (file: File): Promise<boolean> => {
      if (file.size > 4.5 * 1024 * 1024 && storageBackendRef.current !== 'indexeddb') {
        addToast({
          type: 'error',
          title: 'PDF Too Large for Cloud Upload',
          description: 'Please keep resume PDFs under 4.5 MB for serverless storage.',
        });
        return false;
      }

      const token = adminSessionRef.current?.apiToken;
      let fileUrl = '';

      if (token) {
        const uploaded = await cmsApi.uploadMedia(file, file.name, token);
        if (uploaded.reachable) {
          if (uploaded.ok && uploaded.url) {
            fileUrl = uploaded.url;
          } else if (uploaded.unauthorized) {
            setSyncStatus('auth-required');
            addToast({
              type: 'warning',
              title: 'Cloud Session Expired',
              description: 'Saved resume in IndexedDB locally. Sign in again to publish live.',
            });
          } else {
            addToast({
              type: 'error',
              title: 'Resume Upload Failed',
              description: uploaded.error || 'Could not upload resume PDF.',
            });
            return false;
          }
        }
      }

      if (!fileUrl) {
        fileUrl = await readFileAsDataUrl(file);
      }

      updatePortfolio(
        (prev) => ({
          ...prev,
          resume: {
            ...prev.resume,
            fileName: file.name,
            fileUrl,
            fileSizeLabel: formatBytes(file.size),
            updatedAt: new Date().toISOString(),
          },
        }),
        { module: 'Resume Manager', action: `Uploaded resume PDF "${file.name}"` },
      );

      return true;
    },
    [addToast, updatePortfolio],
  );

  const deleteMediaAsset = useCallback(
    async (asset: MediaAsset): Promise<void> => {
      updatePortfolio(
        (prev) => ({
          ...prev,
          media: prev.media.filter((m) => m.id !== asset.id),
        }),
        { module: 'Media Library', action: `Deleted "${asset.name}"` },
      );

      const token = adminSessionRef.current?.apiToken;
      if (token && asset.url.startsWith('/api/media/')) {
        await cmsApi.deleteMedia(asset.id, token);
      }
    },
    [updatePortfolio],
  );

  const syncToCloud = useCallback(async (): Promise<boolean> => {
    const ok = await queueCloudSave(dataRef.current);
    if (ok) {
      addToast({
        type: 'success',
        title: 'Published to Live Cloud',
        description: 'Projects, media, and settings are synced across all devices.',
      });
    }
    return ok;
  }, [addToast, queueCloudSave]);

  const resetToDefault = useCallback(() => {
    const fresh = storageService.resetPortfolio();
    fresh.recentChanges = [
      {
        id: generateId('chg'),
        module: 'System',
        action: 'Reset portfolio configuration to default resume data',
        timestamp: new Date().toISOString(),
      },
    ];
    dataRef.current = fresh;
    setData(fresh);
    void storageService.saveLocalPortfolioAsync(fresh);
    if (adminSessionRef.current?.authenticated) {
      void queueCloudSave(fresh);
    }
    addToast({
      type: 'info',
      title: 'Configuration Reset',
      description: 'Restored default Aryan Hans resume portfolio data.',
    });
  }, [addToast, queueCloudSave]);

  const importConfiguration = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed: unknown = JSON.parse(rawJson);
        const sanitized = sanitizePortfolioData(parsed);
        sanitized.lastSavedAt = new Date().toISOString();
        sanitized.recentChanges = [
          {
            id: generateId('chg'),
            module: 'Config Import',
            action: 'Imported portfolio configuration from JSON file',
            timestamp: sanitized.lastSavedAt,
          },
          ...(sanitized.recentChanges || []),
        ].slice(0, 25);

        dataRef.current = sanitized;
        setData(sanitized);
        void storageService.saveLocalPortfolioAsync(sanitized);
        if (adminSessionRef.current?.authenticated) {
          void queueCloudSave(sanitized);
        }

        addToast({
          type: 'success',
          title: 'Configuration Imported',
          description: 'All sections, projects, media, and theme settings updated.',
        });
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'Invalid JSON structure. Please select a valid exported config file.',
        };
      }
    },
    [addToast, queueCloudSave],
  );

  const resolveMediaAsset = useCallback(
    (mediaId: string): MediaAsset | undefined => {
      return (
        data.media.find((m) => m.id === mediaId) ??
        DEFAULT_PORTFOLIO_DATA.media.find((m) => m.id === mediaId)
      );
    },
    [data.media],
  );

  const resolveMediaUrl = useCallback(
    (mediaId: string, fallbackUrl = '/images/aryan-hero.webp'): string => {
      const asset = resolveMediaAsset(mediaId);
      return asset?.url || fallbackUrl;
    },
    [resolveMediaAsset],
  );

  const loginAdmin = useCallback(
    async (
      email: string,
      password: string,
      remember: boolean,
    ): Promise<{ ok: boolean; error?: string; lockedSeconds?: number }> => {
      const result = await verifyAdminLogin(email, password);
      if (result.ok) {
        const session: AdminSession = {
          authenticated: true,
          email: email.trim().toLowerCase(),
          remember,
          loggedInAt: new Date().toISOString(),
          apiToken: result.apiToken,
          tokenExpiresAt: result.tokenExpiresAt,
        };
        storageService.saveAdminSession(session);
        adminSessionRef.current = session;
        setAdminSession(session);

        // If browser has unpublished local changes, push them to cloud automatically on login
        const pending = await storageService.getPendingSyncFlag();
        if (pending && result.apiToken) {
          void queueCloudSave(dataRef.current, result.apiToken);
        } else if (result.apiToken) {
          setSyncStatus('synced');
          setLastSyncError(null);
        }

        addToast({
          type: 'success',
          title: 'Welcome back, Aryan',
          description: result.apiToken
            ? 'Signed in with live Cloud Storage sync active.'
            : 'Signed in to the Portfolio Admin CMS.',
        });
        return { ok: true };
      }
      return result;
    },
    [addToast, queueCloudSave],
  );

  const changeAdminCredentials = useCallback(
    async (params: { currentPassword: string; newEmail: string; newPassword: string }) => {
      const res = await updateAdminCredentials({
        ...params,
        apiToken: adminSessionRef.current?.apiToken,
      });
      if (res.ok && res.savedCreds) {
        if (adminSessionRef.current) {
          const updatedSession: AdminSession = {
            ...adminSessionRef.current,
            email: res.savedCreds.email,
            ...(res.apiToken ? { apiToken: res.apiToken } : {}),
            ...(res.tokenExpiresAt ? { tokenExpiresAt: res.tokenExpiresAt } : {}),
          };
          storageService.saveAdminSession(updatedSession);
          adminSessionRef.current = updatedSession;
          setAdminSession(updatedSession);
        }
        addToast({
          type: 'success',
          title: 'Credentials Updated',
          description: res.apiToken
            ? 'Your new admin email & hashed password are active on Cloud Storage and this browser.'
            : 'Your new admin email & hashed password are now active in this browser.',
        });
      }
      return res;
    },
    [addToast],
  );

  const resetAdminCredentials = useCallback(() => {
    resetCredentialsToDefault();
    addToast({
      type: 'info',
      title: 'Credentials Reset',
      description: 'Restored default browser admin credentials.',
    });
  }, [addToast]);

  const logoutAdmin = useCallback(() => {
    storageService.clearAdminSession();
    adminSessionRef.current = null;
    setAdminSession(null);
    addToast({
      type: 'info',
      title: 'Signed Out',
      description: 'Admin session locked.',
    });
  }, [addToast]);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      data,
      toasts,
      adminSession,
      storageBackend,
      syncStatus,
      lastSyncError,
      updatePortfolio,
      uploadMediaFile,
      uploadResumeFile,
      deleteMediaAsset,
      syncToCloud,
      resetToDefault,
      importConfiguration,
      resolveMediaUrl,
      resolveMediaAsset,
      addToast,
      dismissToast,
      loginAdmin,
      changeAdminCredentials,
      resetAdminCredentials,
      logoutAdmin,
    }),
    [
      data,
      toasts,
      adminSession,
      storageBackend,
      syncStatus,
      lastSyncError,
      updatePortfolio,
      uploadMediaFile,
      uploadResumeFile,
      deleteMediaAsset,
      syncToCloud,
      resetToDefault,
      importConfiguration,
      resolveMediaUrl,
      resolveMediaAsset,
      addToast,
      dismissToast,
      loginAdmin,
      changeAdminCredentials,
      resetAdminCredentials,
      logoutAdmin,
    ],
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return ctx;
}

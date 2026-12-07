import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_PORTFOLIO_DATA } from '../data/defaultPortfolio';
import {
  StoredCredentials,
  resetCredentialsToDefault,
  updateAdminCredentials,
  verifyAdminLogin,
} from '../services/authService';
import { AdminSession, sanitizePortfolioData, storageService } from '../services/storageService';
import { MediaAsset, PortfolioData } from '../types/portfolio';
import { generateId } from '../utils/fileUtils';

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
  updatePortfolio: (
    updater: (prev: PortfolioData) => PortfolioData,
    logEntry?: { module: string; action: string },
  ) => boolean;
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
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() =>
    storageService.loadAdminSession(),
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast],
  );

  // Sync across browser tabs when localStorage changes
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'aryan_hans_portfolio_data_v4' && e.newValue) {
        setData(storageService.loadPortfolio());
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
      let saveSuccess = true;
      let saveError: string | undefined;

      setData((prev) => {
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

        const result = storageService.savePortfolio(next);
        saveSuccess = result.ok;
        saveError = result.error;
        return result.ok ? next : prev;
      });

      if (!saveSuccess && saveError) {
        addToast({
          type: 'error',
          title: 'Storage Limit Reached',
          description: saveError,
        });
      }

      return saveSuccess;
    },
    [addToast],
  );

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
    storageService.savePortfolio(fresh);
    setData(fresh);
    addToast({
      type: 'info',
      title: 'Configuration Reset',
      description: 'Restored default Aryan Hans resume portfolio data.',
    });
  }, [addToast]);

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

        const res = storageService.savePortfolio(sanitized);
        if (!res.ok) {
          return { ok: false, error: res.error };
        }
        setData(sanitized);
        addToast({
          type: 'success',
          title: 'Configuration Imported',
          description: 'All sections and theme settings updated.',
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Invalid JSON structure. Please select a valid exported config file.' };
      }
    },
    [addToast],
  );

  const resolveMediaAsset = useCallback(
    (mediaId: string): MediaAsset | undefined => {
      return data.media.find((m) => m.id === mediaId) ?? DEFAULT_PORTFOLIO_DATA.media.find((m) => m.id === mediaId);
    },
    [data.media],
  );

  const resolveMediaUrl = useCallback(
    (mediaId: string, fallbackUrl = '/images/aryan-hero.jpg'): string => {
      const asset = resolveMediaAsset(mediaId);
      return asset?.url || fallbackUrl;
    },
    [resolveMediaAsset],
  );

  /**
   * SALTED SHA-256 FRONTEND AUTHENTICATION
   * Credentials are verified against browser localStorage / .env.local hashes via Web Crypto.
   * For public internet production security, pair `/admin` with backend or edge auth (e.g. Cloudflare Access).
   */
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
        };
        storageService.saveAdminSession(session);
        setAdminSession(session);
        addToast({
          type: 'success',
          title: 'Welcome back, Aryan',
          description: 'Signed in to the Portfolio Admin CMS.',
        });
        return { ok: true };
      }
      return result;
    },
    [addToast],
  );

  const changeAdminCredentials = useCallback(
    async (params: { currentPassword: string; newEmail: string; newPassword: string }) => {
      const res = await updateAdminCredentials(params);
      if (res.ok && res.savedCreds) {
        if (adminSession) {
          const updatedSession: AdminSession = {
            ...adminSession,
            email: res.savedCreds.email,
          };
          storageService.saveAdminSession(updatedSession);
          setAdminSession(updatedSession);
        }
        addToast({
          type: 'success',
          title: 'Credentials Updated',
          description: 'Your new admin email & hashed password are now active in this browser.',
        });
      }
      return res;
    },
    [addToast, adminSession],
  );

  const resetAdminCredentials = useCallback(() => {
    resetCredentialsToDefault();
    addToast({
      type: 'info',
      title: 'Credentials Reset',
      description: 'Restored default admin email and password.',
    });
  }, [addToast]);

  const logoutAdmin = useCallback(() => {
    storageService.clearAdminSession();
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
      updatePortfolio,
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
      updatePortfolio,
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

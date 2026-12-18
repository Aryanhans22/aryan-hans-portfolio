import { DEFAULT_PORTFOLIO_DATA } from '../data/defaultPortfolio';
import { PortfolioData } from '../types/portfolio';
import { dataUrlToBlob } from '../utils/fileUtils';

/**
 * STORAGE SERVICE — HYBRID CLOUD (NETLIFY BLOBS) + INDEXEDDB PERSISTENCE
 *
 * 1. Cloud Persistence (`/api/portfolio` + `/api/media`):
 *    On Netlify deployments (`@netlify/blobs`) and local dev (`npm run smtp`),
 *    uploaded screenshots/PDFs are stored as binary objects and served at `/api/media/:id`
 *    while portfolio JSON is stored in strong-consistency object storage (`portfolio-cms`).
 *    Edits made in `/admin` sync globally for all visitors across all devices.
 *
 * 2. Local Persistence (IndexedDB + fast-boot localStorage snapshot):
 *    Replaces the 5 MB `localStorage` bottleneck with high-capacity IndexedDB
 *    (`aryan_hans_portfolio_idb`) and auto-migrates any legacy `localStorage` edits.
 */

const LEGACY_STORAGE_KEY = 'aryan_hans_portfolio_data_v4';
const AUTH_KEY = 'aryan_hans_admin_session_v2';
const IDB_NAME = 'aryan_hans_portfolio_idb';
const IDB_STORE = 'kv';
const IDB_PORTFOLIO_KEY = 'portfolio_data';
const IDB_PENDING_SYNC_KEY = 'pending_cloud_sync';
const MAX_FAST_BOOT_BYTES = 1_400_000;

export type StorageBackendKind = 'netlify-blobs' | 'local-fs' | 'indexeddb';

export interface AdminSession {
  authenticated: boolean;
  email: string;
  remember: boolean;
  loggedInAt: string;
  apiToken?: string;
  tokenExpiresAt?: string;
}

export interface StorageDiagnostics {
  jsonBytes: number;
  projectCount: number;
  mediaCount: number;
  inlineDataUrlCount: number;
  cloudMediaCount: number;
}

const LEGACY_IMAGE_UPGRADES: Record<string, string> = {
  '/images/aryan-hero.jpg': '/images/aryan-hero.webp',
  '/images/aryan-about.jpg': '/images/aryan-about.webp',
  '/images/lp-allinonefunnel.png': '/images/lp-allinonefunnel.webp',
  '/images/lp-coachtra.png': '/images/lp-coachtra.webp',
  '/images/lp-drsumathi.png': '/images/lp-drsumathi.webp',
  '/images/lp-giftpackaging.png': '/images/lp-giftpackaging.webp',
  '/images/lp-golfcarts.png': '/images/lp-golfcarts.webp',
  '/images/lp-moxsh-camp.png': '/images/lp-moxsh-camp.webp',
  '/images/lp-moxsh-martial.png': '/images/lp-moxsh-martial.webp',
  '/images/lp-shailendra.png': '/images/lp-shailendra.webp',
  '/images/lp-upgradeskill.png': '/images/lp-upgradeskill.webp',
  '/images/lp-vqube.png': '/images/lp-vqube.webp',
  '/images/project-aurolingua.svg': '/images/project-aurolingua.svg?v=5',
  '/images/project-basarmir.png': '/images/project-basarmir.webp',
  '/images/project-basarmir.svg': '/images/project-basarmir.webp',
  '/images/project-coachlovenia.png': '/images/project-coachlovenia.webp',
  '/images/project-coachswarna.png': '/images/project-coachswarna.webp',
  '/images/project-digiocraft.png': '/images/project-digiocraft.webp',
  '/images/project-divinegrace.svg': '/images/project-divinegrace.webp',
  '/images/project-drcalm.svg': '/images/project-drcalm.webp',
  '/images/project-drjaydev.png': '/images/project-drjaydev.webp',
  '/images/project-etech.svg': '/images/project-etech.svg?v=5',
  '/images/project-intelicert.svg': '/images/project-intelicert.svg?v=5',
  '/images/project-safarbuddy.svg': '/images/project-safarbuddy.webp',
  '/images/project-sevahealthcare.png': '/images/project-sevahealthcare.webp',
  '/images/lp-moxsh-seminar.svg': '/images/lp-moxsh-seminar.webp',
};

function upgradeLegacyImageUrl(url: unknown): string | unknown {
  if (typeof url !== 'string') return url;
  const basePath = url.split('?')[0];
  return LEGACY_IMAGE_UPGRADES[basePath] ?? url;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeProjectUrlKey(url: unknown): string {
  if (typeof url !== 'string' || !url.trim()) return '';
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${path}`;
  } catch {
    return url.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
  }
}

/**
 * Safely merges persisted data over DEFAULT_PORTFOLIO_DATA so missing or invalid fields
 * from older exports or corrupted storage never crash the UI.
 */
export function sanitizePortfolioData(raw: unknown): PortfolioData {
  if (!isPlainObject(raw)) {
    return structuredClone(DEFAULT_PORTFOLIO_DATA);
  }

  const def = structuredClone(DEFAULT_PORTFOLIO_DATA);
  const rawVersion = typeof raw.version === 'number' ? raw.version : 1;

  let projects = Array.isArray(raw.projects) ? raw.projects : def.projects;
  let media = Array.isArray(raw.media) && raw.media.length > 0 ? raw.media : def.media;

  // Always strip the deprecated "Client Landing Pages" placeholder project & upgrade legacy PNG/JPG media paths
  projects = projects.filter((p) => {
    if (!isPlainObject(p)) return false;
    if (p.id === 'proj-landingpages') return false;
    if (typeof p.title === 'string' && p.title.trim().toLowerCase() === 'client landing pages') {
      return false;
    }
    return true;
  });

  media = media
    .filter((m) => {
      if (!isPlainObject(m)) return false;
      if (m.id === 'media-proj-landingpages' || m.url === '/images/project-landingpages.svg') {
        return false;
      }
      return true;
    })
    .map((m) => {
      if (isPlainObject(m) && typeof m.url === 'string') {
        const nextUrl = upgradeLegacyImageUrl(m.url);
        if (nextUrl !== m.url) {
          return { ...m, url: nextUrl };
        }
      }
      return m;
    });

  // Non-destructively merge newly shipped built-in projects/media for older cached versions
  if (rawVersion < def.version) {
    const existingProjectIds = new Set(
      projects.map((p) => (isPlainObject(p) && typeof p.id === 'string' ? p.id : '')),
    );
    const existingUrlKeys = new Set(
      projects
        .map((p) => (isPlainObject(p) ? normalizeProjectUrlKey(p.liveUrl) : ''))
        .filter(Boolean),
    );

    if (rawVersion < 3 && existingProjectIds.has('proj-basarmir')) {
      projects = projects.map((p) => {
        if (isPlainObject(p) && p.id === 'proj-basarmir' && (!p.liveUrl || p.liveUrl === '')) {
          return { ...p, liveUrl: 'https://basarmir.com/' };
        }
        return p;
      });
      existingUrlKeys.add('basarmir.com');
    }

    const additions = def.projects.filter((p) => {
      if (existingProjectIds.has(p.id)) return false;
      const urlKey = normalizeProjectUrlKey(p.liveUrl);
      return !urlKey || !existingUrlKeys.has(urlKey);
    });
    if (additions.length > 0) {
      projects = [...projects, ...additions];
    }

    const existingMediaIds = new Set(
      media.map((m) => (isPlainObject(m) && typeof m.id === 'string' ? m.id : '')),
    );
    const mediaAdditions = def.media.filter((m) => !existingMediaIds.has(m.id));
    if (mediaAdditions.length > 0) {
      media = [...media, ...mediaAdditions];
    }
  }

  return {
    version: Math.max(rawVersion, def.version),
    lastSavedAt: typeof raw.lastSavedAt === 'string' ? raw.lastSavedAt : def.lastSavedAt,
    settings: isPlainObject(raw.settings)
      ? {
          ...def.settings,
          ...raw.settings,
          sectionVisibility: isPlainObject(raw.settings.sectionVisibility)
            ? { ...def.settings.sectionVisibility, ...raw.settings.sectionVisibility }
            : def.settings.sectionVisibility,
        }
      : def.settings,
    hero: isPlainObject(raw.hero)
      ? {
          ...def.hero,
          ...raw.hero,
          primaryCta: isPlainObject(raw.hero.primaryCta)
            ? { ...def.hero.primaryCta, ...raw.hero.primaryCta }
            : def.hero.primaryCta,
          secondaryCta: isPlainObject(raw.hero.secondaryCta)
            ? { ...def.hero.secondaryCta, ...raw.hero.secondaryCta }
            : def.hero.secondaryCta,
          floatingCards: Array.isArray(raw.hero.floatingCards)
            ? raw.hero.floatingCards
            : def.hero.floatingCards,
        }
      : def.hero,
    about: isPlainObject(raw.about)
      ? {
          ...def.about,
          ...raw.about,
          paragraphs: Array.isArray(raw.about.paragraphs)
            ? raw.about.paragraphs.filter((p): p is string => typeof p === 'string')
            : def.about.paragraphs,
        }
      : def.about,
    skills: Array.isArray(raw.skills) ? raw.skills : def.skills,
    experience: Array.isArray(raw.experience) ? raw.experience : def.experience,
    projects,
    education: Array.isArray(raw.education) ? raw.education : def.education,
    leadership: Array.isArray(raw.leadership) ? raw.leadership : def.leadership,
    languages: Array.isArray(raw.languages)
      ? raw.languages.filter((l): l is string => typeof l === 'string')
      : def.languages,
    marqueeItems: Array.isArray(raw.marqueeItems)
      ? raw.marqueeItems.filter((m): m is string => typeof m === 'string')
      : def.marqueeItems,
    faqs: Array.isArray(raw.faqs) ? raw.faqs : def.faqs,
    contact: isPlainObject(raw.contact)
      ? {
          ...def.contact,
          ...raw.contact,
          formLabels: isPlainObject(raw.contact.formLabels)
            ? { ...def.contact.formLabels, ...raw.contact.formLabels }
            : def.contact.formLabels,
          delivery: isPlainObject(raw.contact.delivery)
            ? { ...def.contact.delivery, ...raw.contact.delivery }
            : def.contact.delivery,
        }
      : def.contact,
    socialLinks: Array.isArray(raw.socialLinks) ? raw.socialLinks : def.socialLinks,
    navigation: isPlainObject(raw.navigation)
      ? {
          ...def.navigation,
          ...raw.navigation,
          items: Array.isArray(raw.navigation.items) ? raw.navigation.items : def.navigation.items,
        }
      : def.navigation,
    seo: isPlainObject(raw.seo) ? { ...def.seo, ...raw.seo } : def.seo,
    theme: isPlainObject(raw.theme) ? { ...def.theme, ...raw.theme } : def.theme,
    media,
    resume: isPlainObject(raw.resume) ? { ...def.resume, ...raw.resume } : def.resume,
    recentChanges: Array.isArray(raw.recentChanges) ? raw.recentChanges : def.recentChanges,
  };
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<boolean> {
  const db = await openIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function readLegacyLocalStorage(): PortfolioData | null {
  try {
    const serialized = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!serialized) return null;
    const parsed: unknown = JSON.parse(serialized);
    return sanitizePortfolioData(parsed);
  } catch {
    return null;
  }
}

function writeFastBootSnapshot(data: PortfolioData): boolean {
  try {
    const serialized = JSON.stringify(data);
    if (serialized.length <= MAX_FAST_BOOT_BYTES) {
      localStorage.setItem(LEGACY_STORAGE_KEY, serialized);
      return true;
    }
    // Remove oversized payload so localStorage stays free for auth/UI state while IndexedDB holds full data.
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return false;
  } catch {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore
    }
    return false;
  }
}

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function estimatePortfolioStorage(data: PortfolioData): StorageDiagnostics {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(data)).length;
  let inlineDataUrlCount = 0;
  let cloudMediaCount = 0;

  for (const item of data.media) {
    if (item.url.startsWith('data:')) inlineDataUrlCount += 1;
    else if (item.url.startsWith('/api/media/')) cloudMediaCount += 1;
  }
  if (data.resume.fileUrl.startsWith('data:')) inlineDataUrlCount += 1;
  else if (data.resume.fileUrl.startsWith('/api/media/')) cloudMediaCount += 1;

  return {
    jsonBytes,
    projectCount: data.projects.length,
    mediaCount: data.media.length,
    inlineDataUrlCount,
    cloudMediaCount,
  };
}

export const cmsApi = {
  async fetchPortfolio(): Promise<{
    reachable: boolean;
    hasData: boolean;
    data: PortfolioData | null;
    storage?: StorageBackendKind;
  }> {
    try {
      const res = await fetch('/api/portfolio', { cache: 'no-store' });
      const payload = await parseJsonSafe<{
        ok?: boolean;
        hasData?: boolean;
        data?: unknown;
        storage?: StorageBackendKind;
      }>(res);
      if (!res.ok || !payload?.ok) {
        return { reachable: false, hasData: false, data: null };
      }
      return {
        reachable: true,
        hasData: Boolean(payload.hasData && payload.data),
        data: payload.hasData && payload.data ? sanitizePortfolioData(payload.data) : null,
        storage: payload.storage || 'netlify-blobs',
      };
    } catch {
      return { reachable: false, hasData: false, data: null };
    }
  },

  async uploadMedia(
    blob: Blob,
    fileName: string,
    token: string,
    assetId?: string,
  ): Promise<{
    reachable: boolean;
    ok: boolean;
    id?: string;
    url?: string;
    unauthorized?: boolean;
    error?: string;
    storage?: StorageBackendKind;
  }> {
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        'Content-Type': blob.type || 'application/octet-stream',
        'X-Media-Name': encodeURIComponent(fileName || 'upload'),
      };
      if (assetId) {
        headers['X-Media-Id'] = assetId;
      }

      const res = await fetch('/api/media', {
        method: 'POST',
        headers,
        body: blob,
      });

      const payload = await parseJsonSafe<{
        ok?: boolean;
        id?: string;
        url?: string;
        error?: string;
        storage?: StorageBackendKind;
      }>(res);

      if (!payload) {
        return { reachable: false, ok: false, error: 'Media API unavailable.' };
      }

      if (res.status === 401) {
        return {
          reachable: true,
          ok: false,
          unauthorized: true,
          error: payload.error || 'Admin session expired. Sign in again.',
        };
      }

      if (!res.ok || !payload.ok || !payload.url || !payload.id) {
        return {
          reachable: true,
          ok: false,
          error: payload.error || 'Failed to store media asset in cloud.',
        };
      }

      return {
        reachable: true,
        ok: true,
        id: payload.id,
        url: payload.url,
        storage: payload.storage || 'netlify-blobs',
      };
    } catch {
      return { reachable: false, ok: false, error: 'Unable to reach media storage service.' };
    }
  },

  async deleteMedia(assetId: string, token: string): Promise<void> {
    try {
      await fetch(`/api/media/${encodeURIComponent(assetId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Non-fatal cleanup
    }
  },

  /**
   * Promotes any remaining inline `data:` media/resume URLs into binary Blob
   * assets on `/api/media`, keeping portfolio JSON lightweight before saving.
   */
  async promoteInlineAssets(
    data: PortfolioData,
    token: string,
  ): Promise<{
    ok: boolean;
    data: PortfolioData;
    reachable: boolean;
    unauthorized?: boolean;
    error?: string;
  }> {
    let working = data;
    const updatedMedia = [...data.media];
    let changed = false;

    for (let i = 0; i < updatedMedia.length; i += 1) {
      const asset = updatedMedia[i];
      if (!asset.url.startsWith('data:')) continue;
      const blob = dataUrlToBlob(asset.url);
      if (!blob) continue;

      const uploaded = await cmsApi.uploadMedia(blob, asset.name || `${asset.id}.webp`, token, asset.id);
      if (!uploaded.reachable || !uploaded.ok || !uploaded.url) {
        return {
          ok: false,
          data: working,
          reachable: uploaded.reachable,
          unauthorized: uploaded.unauthorized,
          error: uploaded.error,
        };
      }
      updatedMedia[i] = { ...asset, url: uploaded.url };
      changed = true;
    }

    let updatedResume = data.resume;
    if (data.resume.fileUrl.startsWith('data:')) {
      const resumeBlob = dataUrlToBlob(data.resume.fileUrl);
      if (resumeBlob) {
        const uploaded = await cmsApi.uploadMedia(
          resumeBlob,
          data.resume.fileName || 'Aryan-Hans-Resume.pdf',
          token,
        );
        if (!uploaded.reachable || !uploaded.ok || !uploaded.url) {
          return {
            ok: false,
            data: working,
            reachable: uploaded.reachable,
            unauthorized: uploaded.unauthorized,
            error: uploaded.error,
          };
        }
        updatedResume = { ...data.resume, fileUrl: uploaded.url };
        changed = true;
      }
    }

    if (changed) {
      working = { ...data, media: updatedMedia, resume: updatedResume };
    }
    return { ok: true, data: working, reachable: true };
  },

  async savePortfolio(
    data: PortfolioData,
    token: string,
  ): Promise<{
    reachable: boolean;
    ok: boolean;
    data?: PortfolioData;
    storage?: StorageBackendKind;
    unauthorized?: boolean;
    error?: string;
  }> {
    const promoted = await cmsApi.promoteInlineAssets(data, token);
    if (!promoted.ok) {
      return {
        reachable: promoted.reachable,
        ok: false,
        unauthorized: promoted.unauthorized,
        error: promoted.error,
      };
    }

    try {
      const res = await fetch('/api/portfolio', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(promoted.data),
      });

      const payload = await parseJsonSafe<{
        ok?: boolean;
        error?: string;
        storage?: StorageBackendKind;
      }>(res);

      if (!payload) {
        return { reachable: false, ok: false, error: 'Portfolio API unavailable.' };
      }

      if (res.status === 401) {
        return {
          reachable: true,
          ok: false,
          unauthorized: true,
          error: payload.error || 'Admin cloud session expired. Sign in again.',
        };
      }

      if (!res.ok || !payload.ok) {
        return {
          reachable: true,
          ok: false,
          error: payload.error || 'Failed to save portfolio to cloud.',
        };
      }

      return {
        reachable: true,
        ok: true,
        data: promoted.data,
        storage: payload.storage || 'netlify-blobs',
      };
    } catch {
      return { reachable: false, ok: false, error: 'Unable to reach portfolio API.' };
    }
  },
};

export const storageService = {
  loadPortfolio(): PortfolioData {
    return readLegacyLocalStorage() ?? structuredClone(DEFAULT_PORTFOLIO_DATA);
  },

  async loadLocalPortfolioAsync(): Promise<PortfolioData | null> {
    const fromIdb = await idbGet<unknown>(IDB_PORTFOLIO_KEY);
    if (fromIdb) {
      return sanitizePortfolioData(fromIdb);
    }

    const fromLegacy = readLegacyLocalStorage();
    if (fromLegacy) {
      await idbSet(IDB_PORTFOLIO_KEY, fromLegacy);
      await idbSet(IDB_PENDING_SYNC_KEY, true);
      return fromLegacy;
    }

    return null;
  },

  async saveLocalPortfolioAsync(data: PortfolioData): Promise<{ ok: boolean; error?: string }> {
    const idbOk = await idbSet(IDB_PORTFOLIO_KEY, data);
    const localOk = writeFastBootSnapshot(data);

    if (idbOk || localOk) {
      return { ok: true };
    }

    return {
      ok: false,
      error: 'Unable to persist portfolio data in browser IndexedDB or localStorage.',
    };
  },

  savePortfolio(data: PortfolioData): { ok: boolean; error?: string } {
    void idbSet(IDB_PORTFOLIO_KEY, data);
    const fastOk = writeFastBootSnapshot(data);
    if (!fastOk && typeof indexedDB === 'undefined') {
      return {
        ok: false,
        error: 'Browser storage limit reached cleanly — please use Cloud Sync or smaller files.',
      };
    }
    return { ok: true };
  },

  async getPendingSyncFlag(): Promise<boolean> {
    const val = await idbGet<boolean>(IDB_PENDING_SYNC_KEY);
    return Boolean(val);
  },

  async setPendingSyncFlag(pending: boolean): Promise<void> {
    if (pending) {
      await idbSet(IDB_PENDING_SYNC_KEY, true);
    } else {
      await idbDelete(IDB_PENDING_SYNC_KEY);
    }
  },

  async resetPortfolioAsync(): Promise<PortfolioData> {
    const fresh = structuredClone(DEFAULT_PORTFOLIO_DATA);
    fresh.lastSavedAt = new Date().toISOString();
    await idbSet(IDB_PORTFOLIO_KEY, fresh);
    await idbDelete(IDB_PENDING_SYNC_KEY);
    writeFastBootSnapshot(fresh);
    return fresh;
  },

  resetPortfolio(): PortfolioData {
    const fresh = structuredClone(DEFAULT_PORTFOLIO_DATA);
    fresh.lastSavedAt = new Date().toISOString();
    void idbSet(IDB_PORTFOLIO_KEY, fresh);
    void idbDelete(IDB_PENDING_SYNC_KEY);
    writeFastBootSnapshot(fresh);
    return fresh;
  },

  loadAdminSession(): AdminSession | null {
    try {
      const persisted = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
      if (!persisted) return null;
      const parsed = JSON.parse(persisted) as AdminSession;
      if (parsed && parsed.authenticated) {
        if (parsed.tokenExpiresAt && Date.now() > Date.parse(parsed.tokenExpiresAt)) {
          return { ...parsed, apiToken: undefined, tokenExpiresAt: undefined };
        }
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  saveAdminSession(session: AdminSession): void {
    const serialized = JSON.stringify(session);
    if (session.remember) {
      localStorage.setItem(AUTH_KEY, serialized);
      sessionStorage.removeItem(AUTH_KEY);
    } else {
      sessionStorage.setItem(AUTH_KEY, serialized);
      localStorage.removeItem(AUTH_KEY);
    }
  },

  clearAdminSession(): void {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
  },
};

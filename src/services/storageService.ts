import { DEFAULT_PORTFOLIO_DATA } from '../data/defaultPortfolio';
import { PortfolioData } from '../types/portfolio';

/**
 * STORAGE SERVICE — FRONTEND-ONLY PERSISTENCE LAYER
 *
 * IMPORTANT TECHNICAL LIMITATIONS:
 * 1. `localStorage` is client-side browser storage and is NOT a secure or multi-user database.
 * 2. Browser `localStorage` typically has a ~5MB total quota; large base64-encoded images or PDFs
 *    may exceed storage limits. When a backend is connected, media & resume uploads should go to
 *    object storage (e.g., S3, Cloudflare R2, or Firebase Storage).
 * 3. Demo admin authentication stored in localStorage/sessionStorage is purely for UI preview
 *    and MUST be replaced with real server-side auth (JWT / OAuth / session cookies) in production.
 *
 * ARCHITECTURE:
 * Keep all persistence calls isolated here so swapping `localStorage` for REST API calls
 * (`fetch('/api/portfolio')`) requires zero changes in page or module components.
 */

const STORAGE_KEY = 'aryan_hans_portfolio_data_v4';
const AUTH_KEY = 'aryan_hans_admin_session_v2';

export interface AdminSession {
  authenticated: boolean;
  email: string;
  remember: boolean;
  loggedInAt: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

  return {
    version: typeof raw.version === 'number' ? raw.version : def.version,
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
    projects: Array.isArray(raw.projects) ? raw.projects : def.projects,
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
    media: Array.isArray(raw.media) && raw.media.length > 0 ? raw.media : def.media,
    resume: isPlainObject(raw.resume) ? { ...def.resume, ...raw.resume } : def.resume,
    recentChanges: Array.isArray(raw.recentChanges) ? raw.recentChanges : def.recentChanges,
  };
}

export const storageService = {
  loadPortfolio(): PortfolioData {
    try {
      const serialized = localStorage.getItem(STORAGE_KEY);
      if (!serialized) {
        return structuredClone(DEFAULT_PORTFOLIO_DATA);
      }
      const parsed: unknown = JSON.parse(serialized);
      return sanitizePortfolioData(parsed);
    } catch (error) {
      console.warn('Failed to parse portfolio data from localStorage; using defaults.', error);
      return structuredClone(DEFAULT_PORTFOLIO_DATA);
    }
  },

  savePortfolio(data: PortfolioData): { ok: boolean; error?: string } {
    try {
      const payload = JSON.stringify(data);
      localStorage.setItem(STORAGE_KEY, payload);
      return { ok: true };
    } catch (error) {
      const message =
        error instanceof DOMException && error.name === 'QuotaExceededError'
          ? 'Browser localStorage quota exceeded. Please remove large uploaded files or use image URLs.'
          : 'Failed to save portfolio configuration to localStorage.';
      console.error(message, error);
      return { ok: false, error: message };
    }
  },

  resetPortfolio(): PortfolioData {
    const fresh = structuredClone(DEFAULT_PORTFOLIO_DATA);
    fresh.lastSavedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage failures on reset
    }
    return fresh;
  },

  loadAdminSession(): AdminSession | null {
    try {
      const persisted = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
      if (!persisted) return null;
      const parsed = JSON.parse(persisted) as AdminSession;
      if (parsed && parsed.authenticated) return parsed;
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

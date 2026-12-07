/**
 * AUTH SERVICE — SALTED SHA-256 FRONTEND AUTHENTICATION LAYER
 *
 * SECURITY HONESTY NOTE:
 * In a pure frontend-only React app (without a backend API or edge auth provider),
 * credentials changed in the UI are saved as salted SHA-256 hashes in this browser's
 * localStorage. While this hides the plaintext password and blocks casual visitors,
 * true server-enforced security for public deployments requires:
 *   1) Build-time hashed credentials via `.env.local` (VITE_ADMIN_EMAIL / VITE_ADMIN_PASSWORD_HASH), AND/OR
 *   2) A real auth provider (Cloudflare Zero Trust Access on `/admin`, Supabase Auth, Firebase Auth, or backend JWT).
 */

const CREDS_KEY = 'aryan_hans_admin_creds_v2';
const GUARD_KEY = 'aryan_hans_login_guard_v1';

const DEFAULT_EMAIL = 'admin@aryanhans.com';
const DEFAULT_SALT = 'd6db81a6674fe3af17a58795cfb74ae5';
// Salted SHA-256 digest of configured admin credentials (no plaintext password stored)
const DEFAULT_HASH = '171df0c70560a8a97a3508a40064b3ef7d814237f4c1028441ce19ec63c6cf48';

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

export interface StoredCredentials {
  email: string;
  salt: string;
  hash: string;
  updatedAt: string;
  source: 'browser' | 'env' | 'default';
}

interface LoginGuardState {
  failures: number;
  lockedUntil: number;
}

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function computeSaltedHash(salt: string, password: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bufferToHex(digest);
  }
  throw new Error('Web Crypto API (crypto.subtle) is required in a secure context (HTTPS or localhost).');
}

function loadGuard(): LoginGuardState {
  try {
    const raw = localStorage.getItem(GUARD_KEY);
    if (!raw) return { failures: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as LoginGuardState;
    return {
      failures: typeof parsed.failures === 'number' ? parsed.failures : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
    };
  } catch {
    return { failures: 0, lockedUntil: 0 };
  }
}

function saveGuard(state: LoginGuardState): void {
  try {
    localStorage.setItem(GUARD_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage error
  }
}

export function clearLoginGuard(): void {
  try {
    localStorage.removeItem(GUARD_KEY);
  } catch {
    // Ignore
  }
}

export function getActiveCredentials(): StoredCredentials {
  // 1. Browser-updated credentials take priority on the admin's device
  try {
    const raw = localStorage.getItem(CREDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Omit<StoredCredentials, 'source'>;
      if (parsed.email && parsed.salt && parsed.hash) {
        return { ...parsed, source: 'browser' };
      }
    }
  } catch {
    // Fall through
  }

  // 2. Build-time environment variables override defaults in deployed bundles
  const envEmail = import.meta.env.VITE_ADMIN_EMAIL as string | undefined;
  const envSalt = import.meta.env.VITE_ADMIN_SALT as string | undefined;
  const envHash = import.meta.env.VITE_ADMIN_PASSWORD_HASH as string | undefined;
  if (envEmail && envSalt && envHash) {
    return {
      email: envEmail.trim().toLowerCase(),
      salt: envSalt,
      hash: envHash,
      updatedAt: 'Build Environment',
      source: 'env',
    };
  }

  // 3. Default credentials fallback
  return {
    email: DEFAULT_EMAIL,
    salt: DEFAULT_SALT,
    hash: DEFAULT_HASH,
    updatedAt: 'Default',
    source: 'default',
  };
}

export function getLockoutRemainingSeconds(): number {
  const guard = loadGuard();
  const remaining = guard.lockedUntil - Date.now();
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

export async function verifyAdminLogin(
  emailInput: string,
  passwordInput: string,
): Promise<{ ok: boolean; error?: string; lockedSeconds?: number }> {
  const lockedSeconds = getLockoutRemainingSeconds();
  if (lockedSeconds > 0) {
    return {
      ok: false,
      lockedSeconds,
      error: `Too many failed attempts. Please wait ${lockedSeconds}s before trying again.`,
    };
  }

  const active = getActiveCredentials();
  const cleanEmail = emailInput.trim().toLowerCase();

  try {
    const candidateHash = await computeSaltedHash(active.salt, passwordInput);
    if (cleanEmail === active.email.toLowerCase() && candidateHash === active.hash) {
      clearLoginGuard();
      return { ok: true };
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to verify credentials in this browser context.',
    };
  }

  const guard = loadGuard();
  const nextFailures = guard.failures + 1;
  if (nextFailures >= MAX_ATTEMPTS) {
    const lockedUntil = Date.now() + LOCKOUT_MS;
    saveGuard({ failures: 0, lockedUntil });
    return {
      ok: false,
      lockedSeconds: Math.ceil(LOCKOUT_MS / 1000),
      error: `Too many failed attempts. Login temporarily locked for ${Math.ceil(LOCKOUT_MS / 1000)}s.`,
    };
  }

  saveGuard({ failures: nextFailures, lockedUntil: 0 });
  return {
    ok: false,
    error: `Invalid email or password (${MAX_ATTEMPTS - nextFailures} attempts remaining).`,
  };
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'New password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return 'Include at least one letter and one number or special character.';
  }
  return null;
}

export async function updateAdminCredentials(params: {
  currentPassword: string;
  newEmail: string;
  newPassword: string;
}): Promise<{ ok: boolean; error?: string; savedCreds?: StoredCredentials }> {
  const active = getActiveCredentials();
  const currentHash = await computeSaltedHash(active.salt, params.currentPassword);

  if (currentHash !== active.hash) {
    return { ok: false, error: 'Current password is incorrect.' };
  }

  const cleanEmail = params.newEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid admin email address.' };
  }

  const strengthError = validatePasswordStrength(params.newPassword);
  if (strengthError) {
    return { ok: false, error: strengthError };
  }

  const newSalt = generateSalt();
  const newHash = await computeSaltedHash(newSalt, params.newPassword);
  const record: StoredCredentials = {
    email: cleanEmail,
    salt: newSalt,
    hash: newHash,
    updatedAt: new Date().toISOString(),
    source: 'browser',
  };

  try {
    localStorage.setItem(
      CREDS_KEY,
      JSON.stringify({
        email: record.email,
        salt: record.salt,
        hash: record.hash,
        updatedAt: record.updatedAt,
      }),
    );
    clearLoginGuard();
    return { ok: true, savedCreds: record };
  } catch {
    return { ok: false, error: 'Unable to persist new credentials to browser storage.' };
  }
}

export function resetCredentialsToDefault(): void {
  try {
    localStorage.removeItem(CREDS_KEY);
    clearLoginGuard();
  } catch {
    // Ignore
  }
}

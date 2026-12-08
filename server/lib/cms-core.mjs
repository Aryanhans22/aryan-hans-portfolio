import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const DEFAULT_ADMIN_CREDS = {
  email: 'admin@aryanhans.com',
  salt: 'd6db81a6674fe3af17a58795cfb74ae5',
  hash: '171df0c70560a8a97a3508a40064b3ef7d814237f4c1028441ce19ec63c6cf48',
  updatedAt: 'Default',
};

export const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
  'application/pdf',
]);

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
export const MAX_PORTFOLIO_BYTES = 4 * 1024 * 1024;
export const DEFAULT_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function getEnvValue(key, fallback = '') {
  if (typeof globalThis.Netlify !== 'undefined' && globalThis.Netlify?.env?.get) {
    return globalThis.Netlify.env.get(key) || process.env[key] || fallback;
  }
  return process.env[key] || fallback;
}

export function generateHexSalt() {
  return randomBytes(16).toString('hex');
}

export function computeSaltedHashHex(salt, password) {
  return createHash('sha256').update(`${salt}:${password}`).digest('hex');
}

export function safeTimingEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || a.length === 0) {
    return false;
  }
  try {
    return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

export function validatePasswordStrengthServer(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'New password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return 'Include at least one letter and one number or special character.';
  }
  return null;
}

function toBase64Url(input) {
  return Buffer.from(input).toString('base64url');
}

function fromBase64Url(str) {
  return Buffer.from(str, 'base64url').toString('utf8');
}

export function issueHmacToken(email, secret, ttlMs = DEFAULT_TOKEN_TTL_MS) {
  const now = Date.now();
  const expiresAt = now + ttlMs;
  const payload = {
    email: String(email).trim().toLowerCase(),
    iat: now,
    exp: expiresAt,
    jti: randomBytes(8).toString('hex'),
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: new Date(expiresAt).toISOString(),
  };
}

export function verifyHmacToken(token, secret) {
  if (typeof token !== 'string' || !secret) {
    return { valid: false };
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false };
  }
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    return { valid: false };
  }
  const expectedSig = createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  if (!safeTimingEqualHex(signature, expectedSig)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(fromBase64Url(encodedPayload));
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.exp !== 'number') {
      return { valid: false };
    }
    if (Date.now() > parsed.exp) {
      return { valid: false };
    }
    return {
      valid: true,
      email: parsed.email,
      expiresAt: new Date(parsed.exp).toISOString(),
    };
  } catch {
    return { valid: false };
  }
}

export function extractBearerToken(authorizationHeader) {
  if (typeof authorizationHeader !== 'string') return '';
  const match = authorizationHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export function sanitizeMediaId(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim();
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export function sanitizeUploadFileName(rawName, mimeType = '') {
  const base = String(rawName || 'asset')
    .replace(/[\r\n"/\\<>]/g, '_')
    .trim()
    .slice(0, 120);
  if (base) return base;
  const ext = mimeType.split('/')[1]?.replace(/[^a-z0-9]/gi, '') || 'bin';
  return `upload.${ext}`;
}

export function generateMediaAssetId(mimeType = '') {
  const prefix = mimeType === 'application/pdf' ? 'resume' : 'media';
  return `${prefix}-${Date.now().toString(36)}-${randomBytes(5).toString('hex')}`;
}

export function validatePortfolioDocument(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return 'Portfolio payload must be a JSON object.';
  }
  if (!Array.isArray(raw.projects)) {
    return 'Portfolio payload must include a projects array.';
  }
  if (!Array.isArray(raw.media)) {
    return 'Portfolio payload must include a media array.';
  }
  return null;
}

export function resolveEnvFallbackCreds() {
  const envEmail = getEnvValue('ADMIN_EMAIL', '') || getEnvValue('VITE_ADMIN_EMAIL', '');
  const envSalt = getEnvValue('ADMIN_SALT', '') || getEnvValue('VITE_ADMIN_SALT', '');
  const envHash =
    getEnvValue('ADMIN_PASSWORD_HASH', '') || getEnvValue('VITE_ADMIN_PASSWORD_HASH', '');
  if (envEmail && envSalt && envHash) {
    return {
      email: envEmail.trim().toLowerCase(),
      salt: envSalt,
      hash: envHash,
      updatedAt: 'Environment',
    };
  }
  return DEFAULT_ADMIN_CREDS;
}

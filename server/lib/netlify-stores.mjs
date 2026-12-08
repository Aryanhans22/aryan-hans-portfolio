import { randomBytes } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import {
  extractBearerToken,
  getEnvValue,
  resolveEnvFallbackCreds,
  verifyHmacToken,
} from './cms-core.mjs';

const STORES_REGION = 'us-east-2';

export function getCmsStore() {
  return getStore({
    name: 'portfolio-cms',
    region: STORES_REGION,
    consistency: 'strong',
  });
}

export function getMediaStore() {
  return getStore({
    name: 'portfolio-media',
    region: STORES_REGION,
    consistency: 'strong',
  });
}

export function getPrivateStore() {
  return getStore({
    name: 'portfolio-private',
    region: STORES_REGION,
    consistency: 'strong',
  });
}

export async function getSigningSecret() {
  const fromEnv = getEnvValue('ADMIN_SESSION_SECRET', '');
  if (fromEnv && fromEnv.length >= 16) {
    return fromEnv;
  }

  const privateStore = getPrivateStore();
  const existing = await privateStore.get('hmac-secret', {
    type: 'text',
    consistency: 'strong',
  });
  if (existing && existing.length >= 16) {
    return existing;
  }

  const generated = randomBytes(32).toString('hex');
  await privateStore.set('hmac-secret', generated, { onlyIfNew: true });
  const persisted = await privateStore.get('hmac-secret', {
    type: 'text',
    consistency: 'strong',
  });
  return persisted || generated;
}

export async function getActiveServerCredentials() {
  const privateStore = getPrivateStore();
  const saved = await privateStore.get('admin-creds', {
    type: 'json',
    consistency: 'strong',
  });
  if (saved && typeof saved.email === 'string' && typeof saved.salt === 'string' && typeof saved.hash === 'string') {
    return {
      email: saved.email.trim().toLowerCase(),
      salt: saved.salt,
      hash: saved.hash,
      updatedAt: saved.updatedAt || 'Saved',
    };
  }
  return resolveEnvFallbackCreds();
}

export async function saveServerCredentials(creds) {
  const privateStore = getPrivateStore();
  await privateStore.setJSON('admin-creds', creds);
}

export async function requireAdminRequest(req) {
  const token = extractBearerToken(req.headers.get('authorization') || '');
  if (!token) {
    return { ok: false, response: Response.json({ ok: false, error: 'Authentication required.' }, { status: 401 }) };
  }
  const secret = await getSigningSecret();
  const verified = verifyHmacToken(token, secret);
  if (!verified.valid) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, error: 'Admin session expired or invalid. Please sign in again.' },
        { status: 401 },
      ),
    };
  }
  return { ok: true, email: verified.email, expiresAt: verified.expiresAt, secret };
}

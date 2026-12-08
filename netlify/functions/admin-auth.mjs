import {
  computeSaltedHashHex,
  generateHexSalt,
  issueHmacToken,
  safeTimingEqualHex,
  validatePasswordStrengthServer,
} from '../../server/lib/cms-core.mjs';
import {
  getActiveServerCredentials,
  getPrivateStore,
  getSigningSecret,
  requireAdminRequest,
  saveServerCredentials,
} from '../../server/lib/netlify-stores.mjs';

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

function getGuardKey(context) {
  const ip = String(context?.ip || 'global').replace(/[^a-zA-Z0-9._:-]/g, '_').slice(0, 64);
  return `login-guard-${ip}`;
}

export default async function handler(req, context) {
  const pathname = new URL(req.url).pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/admin/session') {
      const auth = await requireAdminRequest(req);
      if (!auth.ok) return auth.response;
      return Response.json(
        { ok: true, email: auth.email, expiresAt: auth.expiresAt },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    if (req.method === 'POST' && pathname === '/api/admin/login') {
      const privateStore = getPrivateStore();
      const guardKey = getGuardKey(context);
      const guardRaw = await privateStore.get(guardKey, { type: 'json', consistency: 'strong' });
      const guard =
        guardRaw && typeof guardRaw === 'object'
          ? {
              failures: typeof guardRaw.failures === 'number' ? guardRaw.failures : 0,
              lockedUntil: typeof guardRaw.lockedUntil === 'number' ? guardRaw.lockedUntil : 0,
            }
          : { failures: 0, lockedUntil: 0 };

      const remainingMs = guard.lockedUntil - Date.now();
      if (remainingMs > 0) {
        const lockedSeconds = Math.ceil(remainingMs / 1000);
        return Response.json(
          {
            ok: false,
            lockedSeconds,
            error: `Too many failed attempts. Please wait ${lockedSeconds}s before trying again.`,
          },
          { status: 429 },
        );
      }

      const body = await req.json().catch(() => null);
      const emailInput = String(body?.email || '').trim().toLowerCase();
      const passwordInput = String(body?.password || '');

      const active = await getActiveServerCredentials();
      const candidateHash = computeSaltedHashHex(active.salt, passwordInput);

      if (
        safeTimingEqualHex(emailInput, active.email.toLowerCase()) &&
        safeTimingEqualHex(candidateHash, active.hash)
      ) {
        if (guard.failures > 0 || guard.lockedUntil > 0) {
          await privateStore.delete(guardKey).catch(() => undefined);
        }
        const secret = await getSigningSecret();
        const { token, expiresAt } = issueHmacToken(active.email, secret);
        return Response.json(
          {
            ok: true,
            email: active.email,
            token,
            expiresAt,
          },
          { status: 200, headers: { 'Cache-Control': 'no-store' } },
        );
      }

      const nextFailures = guard.failures + 1;
      if (nextFailures >= MAX_ATTEMPTS) {
        await privateStore.setJSON(guardKey, {
          failures: 0,
          lockedUntil: Date.now() + LOCKOUT_MS,
        });
        const lockedSeconds = Math.ceil(LOCKOUT_MS / 1000);
        return Response.json(
          {
            ok: false,
            lockedSeconds,
            error: `Too many failed attempts. Login temporarily locked for ${lockedSeconds}s.`,
          },
          { status: 429 },
        );
      }

      await privateStore.setJSON(guardKey, { failures: nextFailures, lockedUntil: 0 });
      return Response.json(
        {
          ok: false,
          error: `Invalid email or password (${MAX_ATTEMPTS - nextFailures} attempts remaining).`,
        },
        { status: 401 },
      );
    }

    if (req.method === 'POST' && pathname === '/api/admin/credentials') {
      const auth = await requireAdminRequest(req);
      if (!auth.ok) return auth.response;

      const body = await req.json().catch(() => null);
      const currentPassword = String(body?.currentPassword || '');
      const newEmail = String(body?.newEmail || '').trim().toLowerCase();
      const newPassword = String(body?.newPassword || '');

      const active = await getActiveServerCredentials();
      const currentHash = computeSaltedHashHex(active.salt, currentPassword);
      if (!safeTimingEqualHex(currentHash, active.hash)) {
        return Response.json({ ok: false, error: 'Current password is incorrect.' }, { status: 400 });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        return Response.json({ ok: false, error: 'Please enter a valid admin email address.' }, { status: 400 });
      }

      const strengthError = validatePasswordStrengthServer(newPassword);
      if (strengthError) {
        return Response.json({ ok: false, error: strengthError }, { status: 400 });
      }

      const newSalt = generateHexSalt();
      const newHash = computeSaltedHashHex(newSalt, newPassword);
      const updatedCreds = {
        email: newEmail,
        salt: newSalt,
        hash: newHash,
        updatedAt: new Date().toISOString(),
      };

      await saveServerCredentials(updatedCreds);
      const { token, expiresAt } = issueHmacToken(newEmail, auth.secret);

      return Response.json(
        {
          ok: true,
          token,
          expiresAt,
          savedCreds: {
            email: updatedCreds.email,
            salt: updatedCreds.salt,
            hash: updatedCreds.hash,
            updatedAt: updatedCreds.updatedAt,
          },
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return Response.json({ ok: false, error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('Admin auth function error:', error);
    return Response.json(
      { ok: false, error: 'Authentication service error.' },
      { status: 500 },
    );
  }
}

export const config = {
  path: ['/api/admin/login', '/api/admin/session', '/api/admin/credentials'],
  method: ['GET', 'POST'],
};

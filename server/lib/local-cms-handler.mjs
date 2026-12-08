import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_BYTES,
  MAX_PORTFOLIO_BYTES,
  computeSaltedHashHex,
  extractBearerToken,
  generateHexSalt,
  generateMediaAssetId,
  issueHmacToken,
  resolveEnvFallbackCreds,
  safeTimingEqualHex,
  sanitizeMediaId,
  sanitizeUploadFileName,
  validatePasswordStrengthServer,
  validatePortfolioDocument,
  verifyHmacToken,
} from './cms-core.mjs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Media-Id, X-Media-Name',
};

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    ...CORS_HEADERS,
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function readBufferBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function ensureDirs(cmsDir) {
  await fs.mkdir(path.join(cmsDir, 'media'), { recursive: true });
}

async function readJsonFile(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function getLocalSecret(cmsDir) {
  await ensureDirs(cmsDir);
  const envSecret = process.env.ADMIN_SESSION_SECRET || '';
  if (envSecret.length >= 16) return envSecret;

  const secretPath = path.join(cmsDir, 'hmac-secret.txt');
  try {
    const existing = (await fs.readFile(secretPath, 'utf8')).trim();
    if (existing.length >= 16) return existing;
  } catch {
    // Generate below
  }

  const generated = randomBytes(32).toString('hex');
  await fs.writeFile(secretPath, generated, 'utf8');
  return generated;
}

async function getLocalCreds(cmsDir) {
  const saved = await readJsonFile(path.join(cmsDir, 'admin-creds.json'));
  if (saved && saved.email && saved.salt && saved.hash) {
    return saved;
  }
  return resolveEnvFallbackCreds();
}

async function requireLocalAdmin(req, res, cmsDir) {
  const token = extractBearerToken(req.headers.authorization || '');
  if (!token) {
    sendJson(res, 401, { ok: false, error: 'Authentication required.' });
    return null;
  }
  const secret = await getLocalSecret(cmsDir);
  const verified = verifyHmacToken(token, secret);
  if (!verified.valid) {
    sendJson(res, 401, { ok: false, error: 'Admin session expired or invalid. Please sign in again.' });
    return null;
  }
  return { ...verified, secret };
}

function inferMimeType(rawType, fileName = '') {
  const normalized = String(rawType || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_MEDIA_MIME_TYPES.has(normalized)) return normalized;
  const lower = String(fileName || '').toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  return '';
}

export async function handleLocalCmsRoute(req, res, pathname, projectRoot) {
  const cmsDir = path.join(projectRoot, '.local-cms');

  if (pathname === '/api/admin/session' && req.method === 'GET') {
    const auth = await requireLocalAdmin(req, res, cmsDir);
    if (!auth) return true;
    sendJson(res, 200, { ok: true, email: auth.email, expiresAt: auth.expiresAt });
    return true;
  }

  if (pathname === '/api/admin/login' && req.method === 'POST') {
    try {
      const buf = await readBufferBody(req, 64 * 1024);
      const body = JSON.parse(buf.toString('utf8') || '{}');
      const emailInput = String(body.email || '').trim().toLowerCase();
      const passwordInput = String(body.password || '');
      const creds = await getLocalCreds(cmsDir);
      const candidateHash = computeSaltedHashHex(creds.salt, passwordInput);

      if (
        safeTimingEqualHex(emailInput, creds.email.toLowerCase()) &&
        safeTimingEqualHex(candidateHash, creds.hash)
      ) {
        const secret = await getLocalSecret(cmsDir);
        const { token, expiresAt } = issueHmacToken(creds.email, secret);
        sendJson(res, 200, { ok: true, email: creds.email, token, expiresAt });
        return true;
      }

      sendJson(res, 401, { ok: false, error: 'Invalid email or password.' });
    } catch (err) {
      sendJson(res, err?.statusCode || 400, { ok: false, error: 'Invalid login request.' });
    }
    return true;
  }

  if (pathname === '/api/admin/credentials' && req.method === 'POST') {
    const auth = await requireLocalAdmin(req, res, cmsDir);
    if (!auth) return true;

    try {
      const buf = await readBufferBody(req, 64 * 1024);
      const body = JSON.parse(buf.toString('utf8') || '{}');
      const currentPassword = String(body.currentPassword || '');
      const newEmail = String(body.newEmail || '').trim().toLowerCase();
      const newPassword = String(body.newPassword || '');

      const active = await getLocalCreds(cmsDir);
      const currentHash = computeSaltedHashHex(active.salt, currentPassword);
      if (!safeTimingEqualHex(currentHash, active.hash)) {
        sendJson(res, 400, { ok: false, error: 'Current password is incorrect.' });
        return true;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        sendJson(res, 400, { ok: false, error: 'Please enter a valid admin email address.' });
        return true;
      }
      const strengthError = validatePasswordStrengthServer(newPassword);
      if (strengthError) {
        sendJson(res, 400, { ok: false, error: strengthError });
        return true;
      }

      await ensureDirs(cmsDir);
      const nextCreds = {
        email: newEmail,
        salt: generateHexSalt(),
        hash: '',
        updatedAt: new Date().toISOString(),
      };
      nextCreds.hash = computeSaltedHashHex(nextCreds.salt, newPassword);
      await fs.writeFile(path.join(cmsDir, 'admin-creds.json'), JSON.stringify(nextCreds, null, 2), 'utf8');

      const { token, expiresAt } = issueHmacToken(newEmail, auth.secret);
      sendJson(res, 200, { ok: true, token, expiresAt, savedCreds: nextCreds });
    } catch (err) {
      sendJson(res, err?.statusCode || 400, { ok: false, error: 'Failed to update credentials.' });
    }
    return true;
  }

  if (pathname === '/api/portfolio') {
    const dataPath = path.join(cmsDir, 'portfolio.json');
    if (req.method === 'GET') {
      const saved = await readJsonFile(dataPath);
      sendJson(
        res,
        200,
        {
          ok: true,
          hasData: Boolean(saved),
          data: saved || null,
          storage: 'local-fs',
        },
        { 'Cache-Control': 'no-store, max-age=0' },
      );
      return true;
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const auth = await requireLocalAdmin(req, res, cmsDir);
      if (!auth) return true;
      try {
        const buf = await readBufferBody(req, MAX_PORTFOLIO_BYTES);
        const parsed = JSON.parse(buf.toString('utf8'));
        const errMsg = validatePortfolioDocument(parsed);
        if (errMsg) {
          sendJson(res, 400, { ok: false, error: errMsg });
          return true;
        }
        await ensureDirs(cmsDir);
        const lastSavedAt = parsed.lastSavedAt || new Date().toISOString();
        await fs.writeFile(dataPath, JSON.stringify({ ...parsed, lastSavedAt }, null, 2), 'utf8');
        sendJson(res, 200, { ok: true, lastSavedAt, storage: 'local-fs' });
      } catch (err) {
        sendJson(res, err?.statusCode || 400, {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to save portfolio data.',
        });
      }
      return true;
    }
  }

  if (pathname === '/api/media' && req.method === 'POST') {
    const auth = await requireLocalAdmin(req, res, cmsDir);
    if (!auth) return true;

    try {
      const rawType = req.headers['content-type'] || '';
      const rawNameHeader = String(req.headers['x-media-name'] || 'upload');
      let fileName = rawNameHeader;
      try {
        fileName = decodeURIComponent(rawNameHeader);
      } catch {
        fileName = rawNameHeader;
      }
      fileName = sanitizeUploadFileName(fileName, rawType);
      const mimeType = inferMimeType(rawType, fileName);
      if (!mimeType) {
        sendJson(res, 400, {
          ok: false,
          error: 'Unsupported file format. Upload PNG, JPG, WebP, GIF, SVG, AVIF, or PDF.',
        });
        return true;
      }

      const buffer = await readBufferBody(req, MAX_MEDIA_BYTES);
      if (!buffer.byteLength) {
        sendJson(res, 400, { ok: false, error: 'Uploaded file is empty.' });
        return true;
      }

      const requestedId = sanitizeMediaId(String(req.headers['x-media-id'] || ''));
      const id = requestedId || generateMediaAssetId(mimeType);
      await ensureDirs(cmsDir);
      const mediaPath = path.join(cmsDir, 'media', id);
      const metaPath = path.join(cmsDir, 'media', `${id}.meta.json`);
      await fs.writeFile(mediaPath, buffer);
      await fs.writeFile(
        metaPath,
        JSON.stringify({ contentType: mimeType, fileName, uploadedAt: new Date().toISOString(), size: buffer.byteLength }),
        'utf8',
      );

      sendJson(res, 200, {
        ok: true,
        id,
        url: `/api/media/${id}?v=${Date.now()}`,
        fileName,
        contentType: mimeType,
        size: buffer.byteLength,
        storage: 'local-fs',
      });
    } catch (err) {
      sendJson(res, err?.statusCode || 500, {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to upload media.',
      });
    }
    return true;
  }

  if (pathname.startsWith('/api/media/')) {
    const id = sanitizeMediaId(decodeURIComponent(pathname.slice('/api/media/'.length)));
    if (!id) {
      sendJson(res, 400, { ok: false, error: 'Invalid media ID.' });
      return true;
    }

    const mediaPath = path.join(cmsDir, 'media', id);
    const metaPath = path.join(cmsDir, 'media', `${id}.meta.json`);

    if (req.method === 'GET') {
      try {
        const [data, meta] = await Promise.all([fs.readFile(mediaPath), readJsonFile(metaPath)]);
        const contentType = meta?.contentType || 'application/octet-stream';
        const fileName = sanitizeUploadFileName(meta?.fileName || id, contentType);
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Disposition': `inline; filename="${fileName}"`,
          'Cache-Control': 'public, max-age=3600, must-revalidate',
          ...CORS_HEADERS,
        });
        res.end(data);
      } catch {
        sendJson(res, 404, { ok: false, error: 'Media asset not found.' });
      }
      return true;
    }

    if (req.method === 'DELETE') {
      const auth = await requireLocalAdmin(req, res, cmsDir);
      if (!auth) return true;
      await Promise.all([
        fs.unlink(mediaPath).catch(() => undefined),
        fs.unlink(metaPath).catch(() => undefined),
      ]);
      sendJson(res, 200, { ok: true, id });
      return true;
    }
  }

  return false;
}

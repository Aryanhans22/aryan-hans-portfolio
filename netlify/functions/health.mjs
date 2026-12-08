import { getCmsStore } from '../../server/lib/netlify-stores.mjs';

function getEnv(key, fallback = '') {
  if (typeof globalThis.Netlify !== 'undefined' && globalThis.Netlify?.env?.get) {
    return globalThis.Netlify.env.get(key) || process.env[key] || fallback;
  }
  return process.env[key] || fallback;
}

export default async function handler() {
  const host = getEnv('SMTP_HOST', 'smtp.gmail.com');
  const port = Number(getEnv('SMTP_PORT', '465'));
  const user = getEnv('SMTP_USER', '');
  const pass = getEnv('SMTP_PASS', '');
  const recipient = getEnv('SMTP_TO', '') || user || 'aryanhans8390@gmail.com';
  const smtpConfigured = Boolean(host && user && pass && pass !== 'your-16-char-gmail-app-password');

  let blobsReady = false;
  try {
    const store = getCmsStore();
    await store.getMetadata('portfolio-data', { consistency: 'strong' });
    blobsReady = true;
  } catch {
    blobsReady = false;
  }

  return Response.json(
    {
      ok: true,
      smtpConfigured,
      host,
      port,
      recipient,
      cloudStorage: 'netlify-blobs',
      blobsReady,
    },
    { status: 200 },
  );
}

export const config = {
  path: '/api/health',
  method: ['GET'],
};

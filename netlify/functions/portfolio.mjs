import { MAX_PORTFOLIO_BYTES, validatePortfolioDocument } from '../../server/lib/cms-core.mjs';
import { getCmsStore, requireAdminRequest } from '../../server/lib/netlify-stores.mjs';

const PORTFOLIO_BLOB_KEY = 'portfolio-data';

export default async function handler(req) {
  try {
    const store = getCmsStore();

    if (req.method === 'GET') {
      const saved = await store.get(PORTFOLIO_BLOB_KEY, {
        type: 'json',
        consistency: 'strong',
      });

      return Response.json(
        {
          ok: true,
          hasData: Boolean(saved),
          data: saved || null,
          storage: 'netlify-blobs',
        },
        {
          status: 200,
          headers: { 'Cache-Control': 'no-store, max-age=0' },
        },
      );
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const auth = await requireAdminRequest(req);
      if (!auth.ok) return auth.response;

      const rawText = await req.text();
      if (Buffer.byteLength(rawText, 'utf8') > MAX_PORTFOLIO_BYTES) {
        return Response.json(
          {
            ok: false,
            error:
              'Portfolio JSON payload exceeded limit. Large screenshots must be uploaded via /api/media instead of inline base64.',
          },
          { status: 413 },
        );
      }

      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        return Response.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
      }

      const validationError = validatePortfolioDocument(parsed);
      if (validationError) {
        return Response.json({ ok: false, error: validationError }, { status: 400 });
      }

      const lastSavedAt = parsed.lastSavedAt || new Date().toISOString();
      const nextDoc = { ...parsed, lastSavedAt };

      await store.setJSON(PORTFOLIO_BLOB_KEY, nextDoc, {
        metadata: {
          updatedBy: auth.email,
          updatedAt: lastSavedAt,
        },
      });

      return Response.json(
        {
          ok: true,
          lastSavedAt,
          storage: 'netlify-blobs',
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405 });
  } catch (error) {
    console.error('Portfolio storage function error:', error);
    return Response.json(
      { ok: false, error: 'Failed to access Netlify Blobs portfolio store.' },
      { status: 500 },
    );
  }
}

export const config = {
  path: '/api/portfolio',
  method: ['GET', 'PUT', 'POST'],
};

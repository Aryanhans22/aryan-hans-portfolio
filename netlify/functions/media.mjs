import {
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_BYTES,
  generateMediaAssetId,
  sanitizeMediaId,
  sanitizeUploadFileName,
} from '../../server/lib/cms-core.mjs';
import { getMediaStore, requireAdminRequest } from '../../server/lib/netlify-stores.mjs';

function inferMimeType(rawContentType, fileName = '') {
  const normalized = String(rawContentType || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_MEDIA_MIME_TYPES.has(normalized)) {
    return normalized;
  }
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

function extractMediaIdFromUrl(urlStr) {
  const pathname = new URL(urlStr).pathname;
  if (!pathname.startsWith('/api/media/')) return '';
  const suffix = pathname.slice('/api/media/'.length);
  return sanitizeMediaId(decodeURIComponent(suffix));
}

export default async function handler(req) {
  try {
    const store = getMediaStore();

    if (req.method === 'GET') {
      const id = extractMediaIdFromUrl(req.url);
      if (!id) {
        return Response.json({ ok: false, error: 'Invalid media ID.' }, { status: 400 });
      }

      const ifNoneMatch = req.headers.get('if-none-match');
      if (ifNoneMatch) {
        const meta = await store.getMetadata(id, { consistency: 'strong' });
        if (meta === null) {
          return Response.json({ ok: false, error: 'Media asset not found.' }, { status: 404 });
        }
        if (meta.etag && meta.etag === ifNoneMatch) {
          return new Response(null, { status: 304, headers: { ETag: meta.etag } });
        }
      }

      const entry = await store.getWithMetadata(id, {
        type: 'arrayBuffer',
        consistency: 'strong',
      });
      if (entry === null) {
        return Response.json({ ok: false, error: 'Media asset not found.' }, { status: 404 });
      }

      const contentType = String(entry.metadata?.contentType || 'application/octet-stream');
      const fileName = sanitizeUploadFileName(entry.metadata?.fileName || id, contentType);

      return new Response(entry.data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `inline; filename="${fileName}"`,
          'Cache-Control': 'public, max-age=3600, must-revalidate',
          ...(entry.etag ? { ETag: entry.etag } : {}),
        },
      });
    }

    if (req.method === 'POST') {
      const auth = await requireAdminRequest(req);
      if (!auth.ok) return auth.response;

      const contentTypeHeader = req.headers.get('content-type') || '';
      let buffer;
      let fileName = 'upload';
      let mimeType = '';
      let requestedId = '';

      if (contentTypeHeader.includes('multipart/form-data')) {
        const form = await req.formData();
        const file = form.get('file');
        if (!(file instanceof Blob)) {
          return Response.json({ ok: false, error: 'Missing file in upload form.' }, { status: 400 });
        }
        fileName = sanitizeUploadFileName(form.get('name') || file.name || 'upload', file.type);
        mimeType = inferMimeType(file.type, fileName);
        requestedId = sanitizeMediaId(String(form.get('assetId') || ''));
        buffer = await file.arrayBuffer();
      } else {
        const rawName = req.headers.get('x-media-name') || 'upload';
        try {
          fileName = decodeURIComponent(rawName);
        } catch {
          fileName = rawName;
        }
        fileName = sanitizeUploadFileName(fileName, contentTypeHeader);
        mimeType = inferMimeType(contentTypeHeader, fileName);
        requestedId = sanitizeMediaId(req.headers.get('x-media-id') || '');
        buffer = await req.arrayBuffer();
      }

      if (!mimeType) {
        return Response.json(
          { ok: false, error: 'Unsupported file format. Upload PNG, JPG, WebP, GIF, SVG, AVIF, or PDF.' },
          { status: 400 },
        );
      }

      if (!buffer || buffer.byteLength === 0) {
        return Response.json({ ok: false, error: 'Uploaded file is empty.' }, { status: 400 });
      }

      if (buffer.byteLength > MAX_MEDIA_BYTES) {
        return Response.json(
          { ok: false, error: 'File exceeds the 5 MB serverless upload limit.' },
          { status: 413 },
        );
      }

      const id = requestedId || generateMediaAssetId(mimeType);
      const uploadedAt = new Date().toISOString();

      await store.set(id, buffer, {
        metadata: {
          contentType: mimeType,
          fileName,
          uploadedAt,
          size: buffer.byteLength,
        },
      });

      return Response.json(
        {
          ok: true,
          id,
          url: `/api/media/${id}?v=${Date.now()}`,
          fileName,
          contentType: mimeType,
          size: buffer.byteLength,
          storage: 'netlify-blobs',
        },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    if (req.method === 'DELETE') {
      const auth = await requireAdminRequest(req);
      if (!auth.ok) return auth.response;

      const id = extractMediaIdFromUrl(req.url);
      if (!id) {
        return Response.json({ ok: false, error: 'Invalid media ID.' }, { status: 400 });
      }

      await store.delete(id);
      return Response.json({ ok: true, id }, { status: 200 });
    }

    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405 });
  } catch (error) {
    console.error('Media storage function error:', error);
    return Response.json(
      { ok: false, error: 'Failed to store or serve media asset.' },
      { status: 500 },
    );
  }
}

export const config = {
  path: ['/api/media', '/api/media/*'],
  method: ['GET', 'POST', 'DELETE'],
};

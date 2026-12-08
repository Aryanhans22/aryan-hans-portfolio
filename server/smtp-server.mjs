import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { handleLocalCmsRoute } from './lib/local-cms-handler.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

/**
 * Lightweight `.env` / `.env.local` loader so users don't need an extra dotenv dependency.
 * Environment variables already set in the shell take precedence.
 */
function loadEnvFiles() {
  for (const filename of ['.env', '.env.local']) {
    const filePath = path.join(projectRoot, filename);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvFiles();

const PORT = Number(process.env.SMTP_SERVER_PORT || 3001);

function getSmtpConfig() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === 'true'
    : port === 465;
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  const from = process.env.SMTP_FROM || (user ? `"Portfolio Inquiry" <${user}>` : '');
  const to = process.env.SMTP_TO || user || 'aryanhans8390@gmail.com';

  return {
    host,
    port,
    secure,
    user,
    pass,
    from,
    to,
    configured: Boolean(host && user && pass && pass !== 'your-16-char-gmail-app-password'),
  };
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Media-Id, X-Media-Name',
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Media-Id, X-Media-Name',
    });
    res.end();
    return;
  }

  const url = (req.url || '').split('?')[0];

  if (req.method === 'GET' && url === '/api/health') {
    loadEnvFiles();
    const cfg = getSmtpConfig();
    sendJson(res, 200, {
      ok: true,
      smtpConfigured: cfg.configured,
      host: cfg.host,
      port: cfg.port,
      recipient: cfg.to,
      cloudStorage: 'local-fs',
      blobsReady: true,
    });
    return;
  }

  const handledCms = await handleLocalCmsRoute(req, res, url, projectRoot);
  if (handledCms) {
    return;
  }

  if (req.method === 'POST' && url === '/api/contact') {
    loadEnvFiles();
    const cfg = getSmtpConfig();

    if (!cfg.configured) {
      sendJson(res, 503, {
        ok: false,
        code: 'SMTP_NOT_CONFIGURED',
        error:
          'SMTP credentials are not configured yet. Copy .env.example to .env.local and set SMTP_USER and SMTP_PASS (Gmail App Password), or switch delivery mode to FormSubmit / Web3Forms in Admin.',
      });
      return;
    }

    try {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const subject = String(body.subject || '').trim();
      const message = String(body.message || '').trim();
      const recipientEmail = String(body.recipientEmail || cfg.to).trim();

      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || subject.length < 3 || message.length < 10) {
        sendJson(res, 400, {
          ok: false,
          error: 'Please provide valid name, email, subject, and project details.',
        });
        return;
      }

      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: {
          user: cfg.user,
          pass: cfg.pass,
        },
      });

      await transporter.sendMail({
        from: cfg.from,
        to: recipientEmail || cfg.to,
        replyTo: `"${name}" <${email}>`,
        subject: `[Portfolio Inquiry] ${subject}`,
        text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;background:#0B0B0E;color:#FAFAFA;padding:24px;border-radius:12px;">
            <h2 style="color:#F5B800;margin:0 0 12px;">New Portfolio Inquiry</h2>
            <p style="margin:6px 0;"><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
            <p style="margin:6px 0;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
            <hr style="border:none;border-top:1px solid #27272A;margin:16px 0;" />
            <p style="white-space:pre-wrap;line-height:1.6;color:#E4E4E7;">${escapeHtml(message)}</p>
          </div>
        `,
      });

      sendJson(res, 200, {
        ok: true,
        message: 'Email delivered successfully via SMTP.',
      });
    } catch (err) {
      console.error('SMTP send error:', err);
      sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? `SMTP error: ${err.message}` : 'Failed to send email via SMTP.',
      });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`SMTP API server listening on http://localhost:${PORT}`);
});

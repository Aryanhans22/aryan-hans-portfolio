import nodemailer from 'nodemailer';

function getEnv(key, fallback = '') {
  if (typeof globalThis.Netlify !== 'undefined' && globalThis.Netlify?.env?.get) {
    return globalThis.Netlify.env.get(key) || process.env[key] || fallback;
  }
  return process.env[key] || fallback;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default async function handler(req) {
  const host = getEnv('SMTP_HOST', 'smtp.gmail.com');
  const port = Number(getEnv('SMTP_PORT', '465'));
  const secureEnv = getEnv('SMTP_SECURE', '');
  const secure = secureEnv ? secureEnv === 'true' : port === 465;
  const user = getEnv('SMTP_USER', '');
  const pass = getEnv('SMTP_PASS', '');
  const from = getEnv('SMTP_FROM', '') || (user ? `"Aryan Hans Portfolio" <${user}>` : '');
  const to = getEnv('SMTP_TO', '') || user || 'aryanhans8390@gmail.com';

  if (!user || !pass || pass === 'your-16-char-gmail-app-password') {
    return Response.json(
      {
        ok: false,
        code: 'SMTP_NOT_CONFIGURED',
        error:
          'SMTP environment variables (SMTP_USER / SMTP_PASS) are not configured in Netlify Site Settings.',
      },
      { status: 503 },
    );
  }

  try {
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim();
    const subject = String(body?.subject || '').trim();
    const message = String(body?.message || '').trim();
    const recipientEmail = String(body?.recipientEmail || to).trim();

    if (
      name.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      subject.length < 3 ||
      message.length < 10
    ) {
      return Response.json(
        {
          ok: false,
          error: 'Please provide valid name, email, subject, and project details.',
        },
        { status: 400 },
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: recipientEmail || to,
      replyTo: `"${name}" <${email}>`,
      subject: `[Portfolio Inquiry] ${subject}`,
      text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;background:#070605;color:#f6f1e7;padding:24px;border-radius:12px;">
          <h2 style="color:#e5a220;margin:0 0 12px;">New Portfolio Inquiry</h2>
          <p style="margin:6px 0;"><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
          <p style="margin:6px 0;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
          <hr style="border:none;border-top:1px solid #2b2218;margin:16px 0;" />
          <p style="white-space:pre-wrap;line-height:1.6;color:#f6f1e7;">${escapeHtml(message)}</p>
        </div>
      `,
    });

    return Response.json(
      {
        ok: true,
        message: 'Email delivered successfully via SMTP.',
      },
      { status: 200 },
    );
  } catch (err) {
    console.error('Netlify SMTP error:', err);
    return Response.json(
      {
        ok: false,
        error: err instanceof Error ? `SMTP error: ${err.message}` : 'Failed to send email via SMTP.',
      },
      { status: 500 },
    );
  }
}

export const config = {
  path: '/api/contact',
  method: ['POST'],
};

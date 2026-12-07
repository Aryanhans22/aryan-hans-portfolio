import nodemailer from 'nodemailer';

const HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: HEADERS, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: HEADERS,
      body: JSON.stringify({ ok: false, error: 'Method not allowed' }),
    };
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  const from = process.env.SMTP_FROM || (user ? `"Aryan Hans Portfolio" <${user}>` : '');
  const to = process.env.SMTP_TO || user || 'aryanhans8390@gmail.com';

  if (!user || !pass || pass === 'your-16-char-gmail-app-password') {
    return {
      statusCode: 503,
      headers: HEADERS,
      body: JSON.stringify({
        ok: false,
        code: 'SMTP_NOT_CONFIGURED',
        error:
          'SMTP environment variables (SMTP_USER / SMTP_PASS) are not configured in Netlify Site Settings.',
      }),
    };
  }

  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    const recipientEmail = String(body.recipientEmail || to).trim();

    if (
      name.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      subject.length < 3 ||
      message.length < 10
    ) {
      return {
        statusCode: 400,
        headers: HEADERS,
        body: JSON.stringify({
          ok: false,
          error: 'Please provide valid name, email, subject, and project details.',
        }),
      };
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

    return {
      statusCode: 200,
      headers: HEADERS,
      body: JSON.stringify({
        ok: true,
        message: 'Email delivered successfully via SMTP.',
      }),
    };
  } catch (err) {
    console.error('Netlify SMTP error:', err);
    return {
      statusCode: 500,
      headers: HEADERS,
      body: JSON.stringify({
        ok: false,
        error: err instanceof Error ? `SMTP error: ${err.message}` : 'Failed to send email via SMTP.',
      }),
    };
  }
}

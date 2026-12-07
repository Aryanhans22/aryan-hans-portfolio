import nodemailer from 'nodemailer';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Serverless SMTP handler compatible with Vercel (`/api/contact`).
 * Configure SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_TO in your hosting env vars.
 */
export default async function handler(req, res) {
  if (req.method === 'GET') {
    const configured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
    return res.status(200).json({ ok: true, smtpConfigured: configured });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  const to = process.env.SMTP_TO || user;

  if (!user || !pass) {
    return res.status(503).json({
      ok: false,
      code: 'SMTP_NOT_CONFIGURED',
      error: 'SMTP environment variables (SMTP_USER / SMTP_PASS) are not configured on the server.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || subject.length < 3 || message.length < 10) {
      return res.status(400).json({ ok: false, error: 'Invalid contact form fields.' });
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Portfolio Inquiry" <${user}>`,
      to: String(body.recipientEmail || to),
      replyTo: `"${name}" <${email}>`,
      subject: `[Portfolio Inquiry] ${subject}`,
      text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`,
      html: `<p><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p><p><strong>Subject:</strong> ${escapeHtml(subject)}</p><p>${escapeHtml(message)}</p>`,
    });

    return res.status(200).json({ ok: true, message: 'Email sent via SMTP.' });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'SMTP delivery failed.',
    });
  }
}

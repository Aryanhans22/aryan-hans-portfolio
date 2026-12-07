import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { SectionHeading } from '../components/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export const ContactSection: React.FC = () => {
  const { data, addToast } = usePortfolio();
  const { contact, settings } = data;

  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentRecord, setSentRecord] = useState<FormState | null>(null);

  if (!settings.sectionVisibility.contact) return null;

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.subject.trim() || form.subject.trim().length < 3) {
      nextErrors.subject = 'Please add a short subject.';
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = 'Please share a bit more detail (at least 10 characters).';
    }
    return nextErrors;
  };

  const buildMailtoHref = (payload: FormState = form) => {
    const body = `Name: ${payload.name}\nEmail: ${payload.email}\n\n${payload.message}`;
    return `mailto:${contact.email}?subject=${encodeURIComponent(payload.subject || 'Portfolio Inquiry')}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError(null);
    const validation = validate();
    setErrors(validation);

    if (Object.keys(validation).length > 0) {
      addToast({
        type: 'warning',
        title: 'Check Form Fields',
        description: 'Please fix the highlighted fields before continuing.',
      });
      return;
    }

    setIsSending(true);
    try {
      const mode = contact.delivery?.mode || 'smtp';

      if (mode === 'formsubmit') {
        const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(contact.email)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            _subject: `[Portfolio] ${form.subject.trim()}`,
            message: form.message.trim(),
            _template: 'table',
          }),
        });
        const body = (await res.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
        if (!res.ok || body.success === false || body.success === 'false') {
          throw new Error(body.message || 'FormSubmit could not deliver the message.');
        }
      } else if (mode === 'web3forms') {
        const accessKey = contact.delivery?.web3formsAccessKey?.trim();
        if (!accessKey) {
          throw new Error('Web3Forms access key is not configured in Admin → Contact Information.');
        }
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: accessKey,
            name: form.name.trim(),
            email: form.email.trim(),
            subject: form.subject.trim(),
            message: form.message.trim(),
          }),
        });
        const body = (await res.json().catch(() => ({}))) as { success?: boolean; message?: string };
        if (!res.ok || !body.success) {
          throw new Error(body.message || 'Web3Forms rejected the submission.');
        }
      } else {
        const endpoint = contact.delivery?.smtpEndpoint?.trim() || '/api/contact';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            subject: form.subject.trim(),
            message: form.message.trim(),
            recipientEmail: contact.email,
          }),
        });
        const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !body.ok) {
          throw new Error(
            body.error || 'SMTP service could not process your request. Please check SMTP configuration.',
          );
        }
      }

      setSentRecord({ ...form });
      setForm({ name: '', email: '', subject: '', message: '' });
      addToast({
        type: 'success',
        title: 'Message Sent',
        description: `Your inquiry has been delivered to ${contact.email}.`,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach the mail service right now. You can send directly via your email app below.';
      setSendError(msg);
      addToast({
        type: 'error',
        title: 'Delivery Error',
        description: msg,
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section id="contact" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Links & Contact"
          title={contact.heading}
          subtitle={contact.description}
        />

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Contact Info Cards */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5 space-y-4"
          >
            <GlassCard>
              <a href={`mailto:${contact.email}`} className="flex items-center gap-4 group">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[var(--text-secondary)]">Email</p>
                  <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                    {contact.email}
                  </p>
                </div>
              </a>
            </GlassCard>

            <GlassCard>
              <a
                href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--text-secondary)]">Phone</p>
                  <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    {contact.phone}
                  </p>
                </div>
              </a>
            </GlassCard>

            <GlassCard>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--text-secondary)]">Location</p>
                  <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                    {contact.location}
                  </p>
                </div>
              </div>
            </GlassCard>

            <GlassCard>
              <a
                href={contact.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                  <Linkedin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[var(--text-secondary)]">LinkedIn</p>
                  <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                    {contact.linkedinUrl.replace(/^https?:\/\//, '')}
                  </p>
                </div>
              </a>
            </GlassCard>
          </motion.div>

          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <GlassCard hoverEffect={false} padding="p-6 sm:p-8">
              {sentRecord ? (
                <div className="space-y-5">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-heading text-xl font-bold text-[var(--text-primary)]">
                        Message Sent Successfully
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] mt-1">
                        Thank you, {sentRecord.name}. Your message has been sent to {contact.email} and I&apos;ll get back to you shortly.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white/[0.03] border border-[var(--glass-border)] p-4 space-y-2 text-sm">
                    <p>
                      <span className="text-[var(--text-secondary)]">Subject:</span>{' '}
                      <span className="text-[var(--text-primary)] font-medium">
                        {sentRecord.subject}
                      </span>
                    </p>
                    <p className="pt-2 border-t border-[var(--glass-border)] text-[var(--text-secondary)] whitespace-pre-wrap">
                      {sentRecord.message}
                    </p>
                  </div>

                  <GradientButton variant="primary" onClick={() => setSentRecord(null)}>
                    <span>Send Another Message</span>
                  </GradientButton>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                      >
                        {contact.formLabels.nameLabel}
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder={contact.formLabels.namePlaceholder}
                        className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                      />
                      {errors.name && <p className="text-xs text-rose-400 mt-1">{errors.name}</p>}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                      >
                        {contact.formLabels.emailLabel}
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder={contact.formLabels.emailPlaceholder}
                        className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                      />
                      {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email}</p>}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      {contact.formLabels.subjectLabel}
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      value={form.subject}
                      onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                      placeholder={contact.formLabels.subjectPlaceholder}
                      className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                    />
                    {errors.subject && <p className="text-xs text-rose-400 mt-1">{errors.subject}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      {contact.formLabels.messageLabel}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={form.message}
                      onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                      placeholder={contact.formLabels.messagePlaceholder}
                      className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-primary)] transition-colors resize-none"
                    />
                    {errors.message && <p className="text-xs text-rose-400 mt-1">{errors.message}</p>}
                  </div>

                  {sendError && (
                    <div className="rounded-2xl bg-rose-500/10 border border-rose-500/25 p-3.5 space-y-2.5">
                      <div className="flex items-start gap-2.5 text-xs text-rose-300">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{sendError}</span>
                      </div>
                      <a
                        href={buildMailtoHref()}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Or open directly in your Email App</span>
                      </a>
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <GradientButton
                      type="submit"
                      variant="primary"
                      disabled={isSending}
                      className="px-7 py-3"
                    >
                      {isSending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>{contact.formLabels.submitLabel}</span>
                        </>
                      )}
                    </GradientButton>
                  </div>
                </form>
              )}
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

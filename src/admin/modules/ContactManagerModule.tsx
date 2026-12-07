import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { ContactData, ContactDeliveryMode } from '../../types/portfolio';
import { ADMIN_INPUT_CLASS, AdminField, SaveBar } from '../components/AdminFormHelpers';

export const ContactManagerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [draft, setDraft] = useState<ContactData>(() => structuredClone(data.contact));
  const [smtpHealth, setSmtpHealth] = useState<{
    checked: boolean;
    reachable: boolean;
    configured: boolean;
    detail: string;
  } | null>(null);

  useEffect(() => {
    setDraft(structuredClone(data.contact));
  }, [data.contact]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(data.contact);

  const handleSave = () => {
    const ok = updatePortfolio(
      (prev) => ({ ...prev, contact: draft }),
      { module: 'Contact Manager', action: 'Updated contact details and email delivery config' },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Contact Info Saved' });
    }
  };

  const checkSmtpStatus = async () => {
    try {
      const res = await fetch('/api/health');
      const json = (await res.json()) as {
        ok?: boolean;
        smtpConfigured?: boolean;
        host?: string;
        port?: number;
      };
      if (res.ok && json.ok) {
        setSmtpHealth({
          checked: true,
          reachable: true,
          configured: Boolean(json.smtpConfigured),
          detail: json.smtpConfigured
            ? `Connected to ${json.host}:${json.port} — SMTP ready to send.`
            : 'SMTP API server is running, but SMTP_USER / SMTP_PASS are missing in .env.local.',
        });
        return;
      }
      throw new Error('Unexpected response');
    } catch {
      setSmtpHealth({
        checked: true,
        reachable: false,
        configured: false,
        detail: 'SMTP API server is not reachable on /api/health. Run `npm run smtp` or switch to FormSubmit / Web3Forms.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-5">
          Direct Contact Channels
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <AdminField label="Email Address">
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Phone Number">
            <input
              type="text"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Location">
            <input
              type="text"
              value={draft.location}
              onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="LinkedIn URL">
            <input
              type="url"
              value={draft.linkedinUrl}
              onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
        </div>

        <div className="grid gap-4 mt-4">
          <AdminField label="Section Heading">
            <input
              type="text"
              value={draft.heading}
              onChange={(e) => setDraft({ ...draft, heading: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Section Description">
            <textarea
              rows={3}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
        </div>
      </GlassCard>

      {/* Email & SMTP Delivery Card */}
      <GlassCard hoverEffect={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              Email &amp; SMTP Delivery Settings
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Choose how contact form submissions are delivered to {draft.email}.
            </p>
          </div>
          <GradientButton variant="secondary" onClick={checkSmtpStatus}>
            <Activity className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Check SMTP Status</span>
          </GradientButton>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <AdminField label="Delivery Method">
            <select
              value={draft.delivery?.mode || 'smtp'}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  delivery: {
                    ...(draft.delivery || { smtpEndpoint: '/api/contact', web3formsAccessKey: '' }),
                    mode: e.target.value as ContactDeliveryMode,
                  },
                })
              }
              className={ADMIN_INPUT_CLASS}
            >
              <option value="smtp" className="bg-[#141318]">
                SMTP Backend (/api/contact via Nodemailer)
              </option>
              <option value="formsubmit" className="bg-[#141318]">
                FormSubmit Relay (No server required)
              </option>
              <option value="web3forms" className="bg-[#141318]">
                Web3Forms API (Access Key)
              </option>
            </select>
          </AdminField>

          {draft.delivery?.mode === 'web3forms' ? (
            <AdminField label="Web3Forms Access Key">
              <input
                type="text"
                value={draft.delivery.web3formsAccessKey}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    delivery: { ...draft.delivery, web3formsAccessKey: e.target.value },
                  })
                }
                placeholder="Paste Web3Forms access key"
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          ) : (
            <AdminField label="SMTP Endpoint URL" hint="Default: /api/contact (proxied to port 3001 in dev)">
              <input
                type="text"
                value={draft.delivery?.smtpEndpoint || '/api/contact'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    delivery: {
                      ...(draft.delivery || { mode: 'smtp', web3formsAccessKey: '' }),
                      smtpEndpoint: e.target.value,
                    },
                  })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          )}
        </div>

        {smtpHealth && (
          <div
            className={`mt-4 rounded-xl p-3.5 border text-xs flex items-start gap-2.5 ${
              smtpHealth.configured
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
            }`}
          >
            {smtpHealth.configured ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{smtpHealth.detail}</span>
          </div>
        )}
      </GlassCard>

      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-5">
          Contact Form Labels
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <AdminField label="Name Label">
            <input
              type="text"
              value={draft.formLabels.nameLabel}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  formLabels: { ...draft.formLabels, nameLabel: e.target.value },
                })
              }
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Email Label">
            <input
              type="text"
              value={draft.formLabels.emailLabel}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  formLabels: { ...draft.formLabels, emailLabel: e.target.value },
                })
              }
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Subject Label">
            <input
              type="text"
              value={draft.formLabels.subjectLabel}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  formLabels: { ...draft.formLabels, subjectLabel: e.target.value },
                })
              }
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Message Label">
            <input
              type="text"
              value={draft.formLabels.messageLabel}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  formLabels: { ...draft.formLabels, messageLabel: e.target.value },
                })
              }
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Submit Button Label">
            <input
              type="text"
              value={draft.formLabels.submitLabel}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  formLabels: { ...draft.formLabels, submitLabel: e.target.value },
                })
              }
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
        </div>
      </GlassCard>

      <SaveBar
        dirty={dirty}
        onSave={handleSave}
        onCancel={() => setDraft(structuredClone(data.contact))}
      />
    </div>
  );
};

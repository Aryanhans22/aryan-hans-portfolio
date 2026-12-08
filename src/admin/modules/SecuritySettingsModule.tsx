import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { getActiveCredentials, validatePasswordStrength } from '../../services/authService';
import { ADMIN_INPUT_CLASS, AdminField, AdminToggle } from '../components/AdminFormHelpers';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const SecuritySettingsModule: React.FC = () => {
  const {
    data,
    updatePortfolio,
    changeAdminCredentials,
    resetAdminCredentials,
    logoutAdmin,
    addToast,
  } = usePortfolio();

  const activeCreds = getActiveCredentials();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newEmail, setNewEmail] = useState(activeCreds.email);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const strengthIssue = newPassword ? validatePasswordStrength(newPassword) : null;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (newPassword !== confirmPassword) {
      setFormError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await changeAdminCredentials({
        currentPassword,
        newEmail,
        newPassword,
      });

      if (!res.ok) {
        setFormError(res.error || 'Failed to update credentials.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  const envSnippet = `VITE_ADMIN_EMAIL=${activeCreds.email}\nVITE_ADMIN_SALT=${activeCreds.salt}\nVITE_ADMIN_PASSWORD_HASH=${activeCreds.hash}`;

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(envSnippet);
      setCopiedEnv(true);
      addToast({ type: 'success', title: 'Copied .env.local Config' });
      window.setTimeout(() => setCopiedEnv(false), 2500);
    } catch {
      addToast({ type: 'warning', title: 'Copy manually from the code box below.' });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Status & Access Visibility */}
      <GlassCard hoverEffect={false}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FACC15] to-[var(--accent-primary)] flex items-center justify-center text-[#0B0B0E] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                Admin Access &amp; Privacy Controls
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Credential source:{' '}
                <span className="text-[var(--accent-primary)] font-semibold uppercase">
                  {activeCreds.source}
                </span>{' '}
                · Active email: <code className="text-[var(--text-primary)]">{activeCreds.email}</code>
              </p>
            </div>
          </div>

          <GradientButton variant="secondary" onClick={logoutAdmin}>
            <Lock className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Lock Admin Now</span>
          </GradientButton>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <AdminToggle
            label="Show Admin Icon on Public Site"
            description="Keep OFF in production so visitors don't see an Admin button. Always accessible via /admin or Ctrl+Shift+A."
            checked={data.settings.showAdminLink}
            onChange={(checked) => {
              updatePortfolio(
                (prev) => ({
                  ...prev,
                  settings: { ...prev.settings, showAdminLink: checked },
                }),
                {
                  module: 'Security',
                  action: `${checked ? 'Shown' : 'Hidden'} public admin shortcut links`,
                },
              );
              addToast({
                type: 'info',
                title: checked ? 'Public Admin Link Visible' : 'Stealth Mode Enabled',
                description: checked
                  ? 'Admin icon is visible in navbar and footer.'
                  : 'Admin icon hidden from public site. Visit /admin or press Ctrl+Shift+A.',
              });
            }}
          />

          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-[var(--glass-border)] flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Idle Auto-Lock Timeout</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Automatically lock the CMS after inactivity
              </p>
            </div>
            <select
              value={data.settings.autoLockMinutes}
              onChange={(e) => {
                const mins = parseInt(e.target.value, 10);
                updatePortfolio(
                  (prev) => ({
                    ...prev,
                    settings: { ...prev.settings, autoLockMinutes: mins },
                  }),
                  { module: 'Security', action: `Set auto-lock timeout to ${mins || 'Off'} min` },
                );
                addToast({ type: 'success', title: 'Auto-Lock Updated' });
              }}
              className="px-3 py-2 rounded-xl bg-white/[0.05] border border-[var(--glass-border)] text-xs text-[var(--text-primary)] focus:outline-none"
            >
              <option value={15} className="bg-[#141318]">15 minutes</option>
              <option value={30} className="bg-[#141318]">30 minutes</option>
              <option value={60} className="bg-[#141318]">60 minutes</option>
              <option value={0} className="bg-[#141318]">Disabled</option>
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Change Password Form */}
      <GlassCard hoverEffect={false}>
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              Change Admin Email &amp; Password
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-surface text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? 'Hide' : 'Show'} Passwords</span>
          </button>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-xl">
          <AdminField label="Admin Login Email">
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>

          <AdminField label="Current Password">
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>

          <div className="grid sm:grid-cols-2 gap-4">
            <AdminField
              label="New Password"
              hint="Min 8 chars with at least 1 letter and 1 number or symbol."
            >
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create a strong password"
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField label="Confirm New Password">
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          </div>

          {strengthIssue && (
            <p className="text-xs text-amber-300">{strengthIssue}</p>
          )}

          {formError && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <GradientButton type="submit" variant="primary" disabled={submitting}>
              <KeyRound className="w-4 h-4" />
              <span>{submitting ? 'Hashing & Saving...' : 'Update Password'}</span>
            </GradientButton>

            {activeCreds.source === 'browser' && (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full glass-surface text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Default Credentials</span>
              </button>
            )}
          </div>
        </form>
      </GlassCard>

      {/* Build-Time & Production Architecture Guide */}
      <GlassCard hoverEffect={false}>
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-heading text-base font-bold text-[var(--text-primary)]">
              Important: Browser-Only vs Production Deployment Protection
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Passwords updated above are hashed with salted SHA-256 and saved to Netlify private storage when connected (plus your local browser). If you deploy to multiple environments:
            </p>
            <ul className="mt-2 space-y-1 text-xs text-[var(--text-secondary)] list-disc list-inside">
              <li>
                <strong>Option A (Build-Time Lock):</strong> Copy the hashed credentials below into a{' '}
                <code className="text-[var(--text-primary)]">.env.local</code> file (or Netlify/Vercel env vars) so your new hash applies across all devices.
              </li>
              <li>
                <strong>Option B (True Server Security):</strong> Since Phase 1 has no backend server, enforce real edge/server authentication in production using <strong>Cloudflare Zero Trust Access</strong> on <code>/admin</code>, <strong>Supabase Auth</strong>, or <strong>Firebase Auth</strong>.
              </li>
            </ul>
          </div>
        </div>

        <div className="relative rounded-2xl bg-[#0B0B0E] border border-[var(--glass-border)] p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              .env.local (Salted SHA-256 Hash for Production Build)
            </span>
            <button
              type="button"
              onClick={handleCopyEnv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-surface text-[11px] text-[var(--text-primary)] cursor-pointer"
            >
              {copiedEnv ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedEnv ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="text-xs text-[var(--text-secondary)] font-mono overflow-x-auto leading-relaxed">
            {envSnippet}
          </pre>
        </div>
      </GlassCard>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Restore Default Credentials"
        message="This will clear your custom browser credentials and revert back to the default admin email and password (or .env variables if configured). Continue?"
        confirmLabel="Restore Defaults"
        onConfirm={() => {
          resetAdminCredentials();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};

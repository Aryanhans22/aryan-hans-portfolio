import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AmbientBackground } from '../../components/AmbientBackground';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { getLockoutRemainingSeconds } from '../../services/authService';

export const AdminLogin: React.FC = () => {
  const { loginAdmin } = usePortfolio();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(() => getLockoutRemainingSeconds());

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const rem = getLockoutRemainingSeconds();
      setLockoutSeconds(rem);
      if (rem <= 0) {
        setError(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await loginAdmin(email, password, remember);
      if (!res.ok) {
        if (res.lockedSeconds) {
          setLockoutSeconds(res.lockedSeconds);
        }
        if (res.error) {
          setError(res.error);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4">
      <AmbientBackground />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md"
      >
        <div className="mb-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Portfolio</span>
          </Link>
        </div>

        <GlassCard hoverEffect={false} padding="p-7 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FACC15] via-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-[#0B0B0E] shadow-lg">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold text-[var(--text-primary)]">
                Protected Admin Access
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Aryan Hans — Portfolio Content Control
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-2xl bg-white/[0.03] border border-[var(--glass-border)] p-3.5 flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
            <ShieldAlert className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Sign in with your configured admin email and password. Passwords are verified via salted SHA-256 and locked after 5 failed attempts.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-white/[0.04] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-[var(--glass-border)] bg-white/5 accent-[var(--accent-primary)]"
                />
                <span>Remember session on this device</span>
              </label>
            </div>

            {error && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                {lockoutSeconds > 0
                  ? `Too many failed attempts. Try again in ${lockoutSeconds}s.`
                  : error}
              </p>
            )}

            <GradientButton
              type="submit"
              variant="primary"
              disabled={submitting || lockoutSeconds > 0}
              className="w-full py-3 mt-2"
            >
              {lockoutSeconds > 0
                ? `Locked (${lockoutSeconds}s)`
                : submitting
                  ? 'Verifying...'
                  : 'Sign In to Admin Dashboard'}
            </GradientButton>
          </form>
        </GlassCard>
      </motion.div>
    </div>
  );
};

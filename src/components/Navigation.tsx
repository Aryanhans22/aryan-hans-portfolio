import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import {
  Briefcase,
  Cpu,
  Download,
  FolderKanban,
  Home,
  Mail,
  Menu,
  Shield,
  User,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePortfolio } from '../context/PortfolioContext';
import { useScrollSpy } from '../hooks/useScrollSpy';
import { triggerResumeDownload } from '../utils/fileUtils';
import { GradientButton } from './GradientButton';

interface NavigationProps {
  onNavigateTarget: (href: string) => void;
}

const NAV_ICON_BY_HREF: Record<string, React.ComponentType<{ className?: string }>> = {
  '#home': Home,
  '#about': User,
  '#skills': Cpu,
  '#experience': Briefcase,
  '#projects': FolderKanban,
  '#contact': Mail,
};

export const Navigation: React.FC<NavigationProps> = ({ onNavigateTarget }) => {
  const { data } = usePortfolio();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  const visibleNavItems = useMemo(
    () =>
      [...data.navigation.items]
        .filter((item) => item.visible)
        .sort((a, b) => a.order - b.order),
    [data.navigation.items],
  );

  const sectionIds = useMemo(
    () => visibleNavItems.map((item) => item.href.replace('#', '')).filter(Boolean),
    [visibleNavItems],
  );

  const activeSection = useScrollSpy(sectionIds, 200);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>, href: string) => {
    if (href.startsWith('#')) {
      e.preventDefault();
      setMobileOpen(false);
      onNavigateTarget(href);
    }
  };

  return (
    <>
      {/* Top Scroll Progress Indicator */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
        className="fixed top-0 left-0 right-0 h-[2.5px] z-[70] bg-gradient-to-r from-[#FACC15] via-[var(--accent-primary)] to-[var(--accent-secondary)]"
      />

      {/* Minimal Top Bar */}
      <header className="fixed top-0 inset-x-0 z-50 px-4 sm:px-6 lg:px-10 pt-3.5 pointer-events-none">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="pointer-events-auto max-w-7xl mx-auto glass-surface-strong rounded-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4"
        >
          {/* Left: Brand + Open to work dot */}
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="#home"
              onClick={(e) => handleNavClick(e, '#home')}
              className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-full"
            >
              <span className="w-8 h-8 rounded-full bg-gradient-to-b from-[#f2b93b] to-[#d68f0c] flex items-center justify-center text-[#0d0b09] font-bold text-xs shadow-md">
                AH
              </span>
              <span className="font-heading text-xl text-[var(--text-primary)]">
                Aryan <em className="italic text-[#eba723]">Hans</em>
              </span>
            </a>

            {data.hero.showBadge && data.hero.badge && (
              <span className="hidden md:inline-flex items-center gap-2 pl-3 ml-1 border-l border-[var(--glass-border)] text-xs text-[var(--text-secondary)]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34D399]" />
                <span className="truncate">{data.hero.badge}</span>
              </span>
            )}
          </div>

          {/* Right: Resume Pill + Let's Talk + Admin */}
          <div className="hidden sm:flex items-center gap-2">
            {data.navigation.showCtaButton && (
              <GradientButton
                variant="secondary"
                className="!px-4 !py-2 !text-xs"
                href={data.navigation.ctaHref}
                onClick={() => onNavigateTarget(data.navigation.ctaHref)}
              >
                <span>{data.navigation.ctaLabel}</span>
              </GradientButton>
            )}

            {data.navigation.showResumeButton && (
              <GradientButton
                variant="primary"
                className="!px-4 !py-2 !text-xs"
                onClick={() => triggerResumeDownload(data.resume.fileUrl, data.resume.fileName)}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{data.navigation.resumeButtonLabel}</span>
              </GradientButton>
            )}

            {data.settings.showAdminLink && (
              <Link
                to="/admin"
                title="Open Portfolio Admin CMS"
                aria-label="Open Portfolio Admin CMS"
                className="w-9 h-9 rounded-full glass-surface flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <Shield className="w-4 h-4" />
              </Link>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex sm:hidden items-center gap-2">
            {data.settings.showAdminLink && (
              <Link
                to="/admin"
                aria-label="Admin Dashboard"
                className="w-9 h-9 rounded-full glass-surface flex items-center justify-center text-[var(--text-secondary)]"
              >
                <Shield className="w-4 h-4" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="w-9 h-9 rounded-full glass-surface flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </motion.div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto sm:hidden mt-2.5 max-w-7xl mx-auto glass-surface-strong rounded-3xl p-4 space-y-1.5"
            >
              {visibleNavItems.map((item) => {
                const id = item.href.replace('#', '');
                const isActive = activeSection === id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className={`block px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-white text-[#0B0B0E]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}

              <div className="pt-2 flex flex-col gap-2">
                {data.navigation.showResumeButton && (
                  <GradientButton
                    variant="primary"
                    className="w-full justify-center"
                    onClick={() => {
                      setMobileOpen(false);
                      triggerResumeDownload(data.resume.fileUrl, data.resume.fileName);
                    }}
                  >
                    <Download className="w-4 h-4" />
                    <span>{data.navigation.resumeButtonLabel}</span>
                  </GradientButton>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Signature Floating Bottom Pill Navigation Dock (Desktop & Tablet) */}
      <nav
        aria-label="Primary section dock"
        className="hidden sm:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
      >
        <motion.div
          initial={{ y: 28, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
          className="glass-surface-strong rounded-full p-1.5 flex items-center gap-1 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.9)]"
        >
          {visibleNavItems.map((item) => {
            const id = item.href.replace('#', '');
            const isActive = activeSection === id;
            const Icon = NAV_ICON_BY_HREF[item.href] || Home;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href)}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-[#0B0B0E] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="bottom-dock-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{item.label}</span>
              </a>
            );
          })}
        </motion.div>
      </nav>
    </>
  );
};

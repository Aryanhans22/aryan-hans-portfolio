import React from 'react';
import { Download, Mail, MapPin, Phone, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePortfolio } from '../context/PortfolioContext';
import { isValidUrl, triggerResumeDownload } from '../utils/fileUtils';
import { IconRenderer } from './IconRenderer';

interface FooterProps {
  onNavigateTarget?: (href: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateTarget }) => {
  const { data } = usePortfolio();

  const visibleNav = [...data.navigation.items]
    .filter((i) => i.visible)
    .sort((a, b) => a.order - b.order);

  const activeSocials = [...data.socialLinks]
    .filter((s) => s.visible && isValidUrl(s.url))
    .sort((a, b) => a.order - b.order);

  const handleAnchor = (e: React.MouseEvent, href: string) => {
    if (href.startsWith('#') && onNavigateTarget) {
      e.preventDefault();
      onNavigateTarget(href);
    }
  };

  return (
    <footer className="relative bg-[#070605] overflow-hidden">
      {/* Subtle animated amber hairline divider */}
      <div className="h-[2px] w-full gradient-border-line opacity-80" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12">
          {/* Column 1: Editorial Brand Wordmark */}
          <div className="lg:col-span-4">
            <a
              href="#home"
              onClick={(e) => handleAnchor(e, '#home')}
              className="inline-block font-heading text-3xl text-[var(--text-primary)]"
            >
              Aryan <em className="italic text-[#eba723]">Hans</em>
            </a>
            <p className="font-heading italic text-lg text-[var(--accent-primary)] mt-2">
              Modern web. Smart automation. Real growth.
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-3 max-w-xs leading-relaxed">
              {data.settings.footerSubtext}
            </p>
          </div>

          {/* Column 2: Sections */}
          <div className="lg:col-span-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-secondary)] mb-4">
              SECTIONS
            </p>
            <ul className="space-y-2.5 text-sm text-[var(--text-primary)]/85">
              {visibleNav.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    onClick={(e) => handleAnchor(e, item.href)}
                    className="hover:text-[var(--accent-primary)] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              {data.settings.sectionVisibility.faq && (
                <li>
                  <a
                    href="#faq"
                    onClick={(e) => handleAnchor(e, '#faq')}
                    className="hover:text-[var(--accent-primary)] transition-colors"
                  >
                    FAQ
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Column 3: Direct Connect */}
          <div className="lg:col-span-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-secondary)] mb-4">
              CONNECT
            </p>
            <ul className="space-y-3 text-sm text-[var(--text-primary)]/85">
              <li>
                <a
                  href={`mailto:${data.contact.email}`}
                  className="inline-flex items-center gap-2 hover:text-[var(--accent-primary)] transition-colors break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>{data.contact.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={`tel:${data.contact.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 hover:text-[var(--accent-primary)] transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>{data.contact.phone}</span>
                </a>
              </li>
              <li className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span>{data.contact.location}</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Social Pill Grid & Resume */}
          <div className="lg:col-span-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-secondary)] mb-4">
              LINKS
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {activeSocials.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target={soc.url.startsWith('mailto:') ? undefined : '_blank'}
                  rel={soc.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                  aria-label={soc.label || soc.platform}
                  className="px-3.5 py-2 rounded-full bg-[#15110c] border border-white/10 text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)] inline-flex items-center gap-2 transition-colors"
                >
                  <IconRenderer name={soc.icon} className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span className="truncate">{soc.platform}</span>
                </a>
              ))}

              <button
                type="button"
                onClick={() => triggerResumeDownload(data.resume.fileUrl, data.resume.fileName)}
                className="col-span-2 px-3.5 py-2 rounded-full bg-[#15110c] border border-white/10 text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>{data.resume.downloadButtonLabel}</span>
              </button>

              {data.settings.showAdminLink && (
                <Link
                  to="/admin"
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#15110c] border border-white/10 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Admin CMS</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="py-5 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <p>{data.settings.copyrightText}</p>
          <p>{data.contact.location}</p>
        </div>
      </div>

      {/* Massive Edge-to-Edge Outlined Footer Wordmark + Floating Dock Breathing Space */}
      <div
        aria-hidden="true"
        className="footer-wordmark text-[17vw] text-center select-none pointer-events-none pb-20 sm:pb-24 translate-y-4"
      >
        {data.settings.logoText}
      </div>
    </footer>
  );
};

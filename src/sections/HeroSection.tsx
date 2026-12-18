import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Download, Linkedin, Mail, MapPin, Phone } from 'lucide-react';
import { GradientButton } from '../components/GradientButton';
import { IconRenderer } from '../components/IconRenderer';
import { usePortfolio } from '../context/PortfolioContext';
import { isValidUrl, triggerResumeDownload } from '../utils/fileUtils';

interface HeroSectionProps {
  onNavigateTarget: (href: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigateTarget }) => {
  const { data, resolveMediaUrl } = usePortfolio();
  const { hero, socialLinks, resume, settings, contact } = data;
  const prefersReduced = useReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start start', 'end start'],
  });

  const portraitY = useTransform(scrollYProgress, [0, 1], [0, 38]);
  const portraitScale = useTransform(scrollYProgress, [0, 1], [1, 1.04]);

  if (!settings.sectionVisibility.hero) return null;

  const activeSocials = [...socialLinks]
    .filter((s) => s.visible && isValidUrl(s.url))
    .sort((a, b) => a.order - b.order);

  const [imgSrcFallback, setImgSrcFallback] = React.useState(false);
  const profileUrl = imgSrcFallback
    ? '/images/profile-avatar.svg'
    : resolveMediaUrl(hero.profileImageId, '/images/aryan-hero.webp');
  const shouldAnimate = !prefersReduced && data.theme.animationIntensity !== 'minimal';

  React.useEffect(() => {
    setImgSrcFallback(false);
  }, [hero.profileImageId]);

  return (
    <section id="home" className="relative pt-22 sm:pt-24 pb-20 sm:pb-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Dark Studio Bento Canvas inspired by reference */}
        <motion.div
          ref={frameRef}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="studio-frame relative overflow-hidden p-6 sm:p-9 lg:p-10"
        >
          {/* Warm Amber / Burnt Orange Atmospheric Backlight on right */}
          <div
            aria-hidden="true"
            className="absolute -top-16 -right-12 w-[560px] h-[560px] rounded-full blur-[95px] opacity-60 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(234,88,12,0.75) 0%, rgba(245,184,0,0.28) 45%, transparent 72%)',
            }}
          />

          {/* Top Canvas Bar inside frame (Open to work + Download Resume) */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/[0.07]">
            {hero.showBadge && hero.badge ? (
              <div className="inline-flex items-center gap-2.5 text-xs font-medium tracking-wider text-[var(--text-primary)]">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34D399] animate-pulse" />
                <span>{hero.badge}</span>
              </div>
            ) : (
              <div />
            )}

            {hero.showStatusIndicator && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs text-[var(--text-secondary)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
                <span>{hero.statusText}</span>
              </div>
            )}
          </div>

          <div className="relative z-10 grid lg:grid-cols-12 gap-10 lg:gap-8 items-center pt-8 lg:pt-10">
            {/* Left Column: Editorial Typography + 2x2 Contact Grid */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-[#f2c25a] mb-3">
                  {settings.professionalTitle}
                </p>

                <h1 className="font-heading text-5xl sm:text-7xl lg:text-[5rem] tracking-tight leading-[0.96] text-[var(--text-primary)]">
                  Aryan <em className="italic text-[#eba723]">Hans</em>
                </h1>

                <p className="mt-5 font-heading text-2xl sm:text-3xl text-[var(--text-primary)]/95 leading-tight">
                  {hero.headingLine1}{' '}
                  <em className="italic text-[#eba723]">{hero.headingHighlight1}</em>{' '}
                  {hero.headingLine2 ? `${hero.headingLine2} ` : ''}
                  <em className="italic text-[#eba723]">{hero.headingHighlight2}</em> Business Growth.
                </p>

                <p className="mt-3 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
                  {hero.description}
                </p>
              </div>

              {/* 2x2 Reference-Inspired Contact & Identity Info Grid */}
              <div className="grid sm:grid-cols-2 gap-3.5 pt-2 max-w-xl">
                <a
                  href={`mailto:${contact.email}`}
                  className="flex items-center gap-3 text-xs sm:text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors group"
                >
                  <span className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] group-hover:border-[var(--accent-primary)]/50 transition-colors shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <span className="truncate">{contact.email}</span>
                </a>

                <a
                  href={contact.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-xs sm:text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors group"
                >
                  <span className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] group-hover:border-[var(--accent-primary)]/50 transition-colors shrink-0">
                    <Linkedin className="w-4 h-4" />
                  </span>
                  <span className="truncate">
                    {contact.linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
                  </span>
                </a>

                <a
                  href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                  className="flex items-center gap-3 text-xs sm:text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors group"
                >
                  <span className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] group-hover:border-[var(--accent-primary)]/50 transition-colors shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <span>{contact.phone}</span>
                </a>

                <div className="flex items-center gap-3 text-xs sm:text-sm text-[var(--text-secondary)]">
                  <span className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <span>{contact.location}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {hero.primaryCta.visible && (
                  <GradientButton
                    variant="primary"
                    onClick={() => onNavigateTarget(hero.primaryCta.href)}
                    className="px-6 py-3"
                  >
                    <span>{hero.primaryCta.label}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </GradientButton>
                )}

                {hero.secondaryCta.visible && (
                  <GradientButton
                    variant="secondary"
                    onClick={() => onNavigateTarget(hero.secondaryCta.href)}
                    className="px-6 py-3"
                  >
                    <span>{hero.secondaryCta.label}</span>
                  </GradientButton>
                )}

                {hero.showResumeButton && (
                  <GradientButton
                    variant="ghost"
                    onClick={() => triggerResumeDownload(resume.fileUrl, resume.fileName)}
                    className="px-4 py-3 border border-white/10 rounded-full"
                  >
                    <Download className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>{hero.resumeButtonLabel}</span>
                  </GradientButton>
                )}
              </div>

              {/* Conditional Social Pills */}
              {hero.showSocialIcons && activeSocials.length > 0 && (
                <div className="flex items-center gap-2.5 pt-1">
                  {activeSocials.map((soc) => (
                    <a
                      key={soc.id}
                      href={soc.url}
                      target={soc.url.startsWith('mailto:') ? undefined : '_blank'}
                      rel={soc.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                      aria-label={soc.label || soc.platform}
                      title={soc.platform}
                      className="w-9 h-9 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)]/40 transition-all"
                    >
                      <IconRenderer name={soc.icon} className="w-4 h-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Rim-Lit Editorial Portrait + Subtle Floating Stats */}
            {hero.showIdentityPanel && (
              <div className="lg:col-span-5 relative flex flex-col items-center justify-end">
                <motion.div
                  style={shouldAnimate ? { y: portraitY, scale: portraitScale } : undefined}
                  className="relative w-full max-w-[390px] mx-auto"
                >
                  {/* Orbital ring accent */}
                  {hero.showOrbitalElements && (
                    <motion.div
                      aria-hidden="true"
                      animate={shouldAnimate ? { rotate: 360 } : undefined}
                      transition={{ duration: 32, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-4 rounded-full border border-dashed border-[var(--accent-primary)]/25 pointer-events-none"
                    >
                      <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[var(--accent-primary)] shadow-[0_0_12px_var(--accent-primary)]" />
                    </motion.div>
                  )}

                  <div className="relative aspect-[4/4.6] rounded-3xl overflow-hidden border border-white/10 bg-[#0B0B0E]/60">
                    <img
                      src={profileUrl}
                      alt={settings.siteName}
                      width={720}
                      height={900}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      onError={() => setImgSrcFallback(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </motion.div>

                {/* Crisp Floating Highlight Row */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-2.5 mt-4">
                  {hero.floatingCards
                    .filter((c) => c.visible)
                    .slice(0, 3)
                    .map((card, idx) => (
                      <motion.div
                        key={card.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.25 + idx * 0.08 }}
                        whileHover={{ y: -2 }}
                        className="rounded-2xl bg-[#111015]/85 backdrop-blur-md border border-white/10 px-3.5 py-2.5 flex items-center gap-2.5"
                      >
                        <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/30 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                          <IconRenderer name={card.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {card.label}
                          </p>
                          <p className="text-[10px] text-[var(--text-secondary)] truncate">
                            {card.sublabel}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

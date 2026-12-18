import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Download, MapPin, Sparkles } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { SectionHeading } from '../components/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';
import { triggerResumeDownload } from '../utils/fileUtils';

export const AboutSection: React.FC = () => {
  const { data, resolveMediaUrl } = usePortfolio();
  const { about, resume, settings } = data;
  const [imgFallback, setImgFallback] = React.useState(false);

  React.useEffect(() => {
    setImgFallback(false);
  }, [about.profileImageId]);

  if (!settings.sectionVisibility.about || !about.visible) return null;

  const profileUrl = imgFallback
    ? '/images/profile-avatar.svg'
    : resolveMediaUrl(about.profileImageId, '/images/aryan-about.webp');

  return (
    <section id="about" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Summary"
          title={about.heading}
          subtitle="Combining modern web development with conversion-focused funnels and CRM automation."
        />

        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Image Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '80px' }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-5"
          >
            <GlassCard padding="p-3" className="max-w-md mx-auto">
              <div className="relative aspect-[4/4.4] rounded-2xl overflow-hidden bg-[#0E0E12] border border-white/10">
                <img
                  src={profileUrl}
                  alt="Aryan Hans"
                  width={720}
                  height={900}
                  decoding="async"
                  onError={() => setImgFallback(true)}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0E]/90 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 glass-surface-strong rounded-2xl p-3.5 border border-white/15">
                  <p className="text-[11px] font-semibold text-[var(--accent-primary)] uppercase tracking-wider">
                    Currently At
                  </p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    {about.currentPosition} · {about.currentCompany}
                  </p>
                </div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Right Narrative & Highlights */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7"
          >
            <GlassCard padding="p-7 sm:p-8" hoverEffect={false}>
              <div className="space-y-4 text-base text-[var(--text-secondary)] leading-relaxed">
                {about.paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className={index === 0 ? 'text-[var(--text-primary)] font-medium text-lg' : ''}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <div className="mt-8 pt-6 border-t border-[var(--glass-border)] grid sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-white/[0.03] border border-[var(--glass-border)] p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <MapPin className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>Location</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {about.location}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.03] border border-[var(--glass-border)] p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <Briefcase className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>Current Company</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {about.currentCompany}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.03] border border-[var(--glass-border)] p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>Focus</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {about.experienceSummary}
                  </p>
                </div>
              </div>

              <div className="mt-7">
                <GradientButton
                  variant="primary"
                  onClick={() => triggerResumeDownload(resume.fileUrl, resume.fileName)}
                >
                  <Download className="w-4 h-4" />
                  <span>{about.resumeButtonLabel}</span>
                </GradientButton>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Languages, MapPin, Presentation } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { SectionHeading } from '../components/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';

export const LeadershipSection: React.FC = () => {
  const { data } = usePortfolio();

  if (!data.settings.sectionVisibility.leadership) return null;

  const visibleLeadership = data.leadership.filter((l) => l.visible);

  return (
    <section id="leadership" className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Community & Communication"
          title="Leadership &"
          highlight="Languages"
        />

        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 space-y-4">
            {visibleLeadership.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="h-full"
              >
                <GlassCard className="h-full">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                        <Presentation className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-heading text-xl font-bold text-[var(--text-primary)]">
                          {item.title}
                        </h3>
                        <p className="text-sm font-medium text-[var(--accent-primary)] mt-0.5">
                          {item.organization}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-[var(--glass-border)]">
                        <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        {item.period}
                      </span>
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/[0.04] border border-[var(--glass-border)]">
                        <MapPin className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                        {item.location}
                      </span>
                    </div>
                  </div>

                  <p className="mt-4 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </GlassCard>
              </motion.div>
            ))}
          </div>

          {/* Languages Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="lg:col-span-4"
          >
            <GlassCard className="h-full flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] mb-4">
                  <Languages className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-xl font-bold text-[var(--accent-primary)]">
                  Languages
                </h3>
                <p className="text-sm text-[var(--text-secondary)] mt-1">
                  Fluent communication for global and regional client collaboration.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 mt-6">
                {data.languages.map((lang) => (
                  <span
                    key={lang}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-white/[0.04] border border-[var(--glass-border)] text-[var(--text-primary)]"
                  >
                    <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                    {lang}
                  </span>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

import React from 'react';
import { motion } from 'framer-motion';
import { Award, Calendar, GraduationCap, MapPin } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { SectionHeading } from '../components/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';

export const EducationSection: React.FC = () => {
  const { data } = usePortfolio();

  if (!data.settings.sectionVisibility.education) return null;

  const visibleItems = [...data.education]
    .filter((item) => item.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <section id="education" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Academic Foundation"
          title="Education &"
          highlight="Certificates"
          subtitle="Formal computer science education paired with focused web development certifications."
        />

        <GlassCard hoverEffect={false} padding="p-6 sm:p-8">
          <div className="divide-y divide-[var(--glass-border)]">
            {visibleItems.map((edu, index) => (
              <motion.div
                key={edu.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.38, delay: index * 0.08 }}
                className="py-5 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="mt-1 w-10 h-10 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
                    {edu.type === 'degree' ? (
                      <GraduationCap className="w-5 h-5" />
                    ) : (
                      <Award className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                      <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                        {edu.title}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-white/[0.04] border border-[var(--glass-border)] text-[var(--text-secondary)]">
                        {edu.type === 'degree' ? 'Degree' : 'Certificate'}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[var(--accent-primary)] mt-1">
                      {edu.institution}
                    </p>
                    {edu.description && (
                      <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-2xl leading-relaxed">
                        {edu.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2 text-xs text-[var(--text-secondary)] shrink-0 pl-14 md:pl-0">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-[var(--glass-border)]">
                    <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    {edu.period}
                  </span>
                  {edu.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                      {edu.location}
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </GlassCard>
      </div>
    </section>
  );
};

import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Calendar, CheckCircle2, MapPin } from 'lucide-react';
import { ExperienceItem } from '../types/portfolio';
import { GlassCard } from './GlassCard';

interface ExperienceTimelineProps {
  items: ExperienceItem[];
}

export const ExperienceTimeline: React.FC<ExperienceTimelineProps> = ({ items }) => {
  return (
    <div className="relative max-w-4xl">
      {/* Vertical amber rail */}
      <div
        aria-hidden="true"
        className="absolute left-5 sm:left-7 top-3 bottom-3 w-[2px] bg-gradient-to-b from-[var(--accent-primary)] via-[var(--accent-secondary)] to-transparent opacity-50"
      />

      <div className="space-y-7">
        {items.map((exp, index) => (
          <motion.div
            key={exp.id}
            initial={{ opacity: 0, x: -18 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.45, delay: index * 0.09 }}
            className="relative pl-14 sm:pl-18"
          >
            {/* Timeline Node */}
            <div
              aria-hidden="true"
              className={`absolute left-2 sm:left-4 top-6 w-6 h-6 rounded-full flex items-center justify-center border ${
                exp.isCurrent
                  ? 'bg-[var(--accent-primary)]/20 border-[var(--accent-primary)] shadow-[0_0_18px_rgba(245,184,0,0.55)]'
                  : 'bg-[var(--bg-secondary)] border-[var(--glass-border)]'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  exp.isCurrent ? 'bg-[var(--accent-primary)] animate-pulse' : 'bg-[var(--accent-secondary)]'
                }`}
              />
            </div>

            <GlassCard padding="p-6 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-heading text-xl font-bold text-[var(--text-primary)]">
                      {exp.role}
                    </h3>
                    {exp.isCurrent && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 mt-1.5 text-sm text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-primary)]">
                      <Briefcase className="w-4 h-4" />
                      {exp.company}
                    </span>
                    {exp.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                        {exp.location}
                      </span>
                    )}
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/[0.04] border border-[var(--glass-border)] text-[var(--text-secondary)] shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  {exp.period}
                </span>
              </div>

              <ul className="mt-5 space-y-2.5">
                {exp.responsibilities.map((resp, rIdx) => (
                  <li
                    key={rIdx}
                    className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)] leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                    <span>{resp}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

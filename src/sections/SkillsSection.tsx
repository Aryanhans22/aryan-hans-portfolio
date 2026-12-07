import React, { useMemo, useState } from 'react';
import { GlassCard } from '../components/GlassCard';
import { SectionHeading } from '../components/SectionHeading';
import { SkillCard } from '../components/SkillCard';
import { usePortfolio } from '../context/PortfolioContext';
import { SkillCategory } from '../types/portfolio';

const CATEGORIES: Array<'All' | SkillCategory> = [
  'All',
  'CRM & Automation',
  'CMS & E-commerce',
  'Frontend Development',
  'SEO & Integrations',
  'Programming & Databases',
];

export const SkillsSection: React.FC = () => {
  const { data } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');

  const visibleSkills = useMemo(
    () =>
      [...data.skills]
        .filter((s) => s.visible)
        .sort((a, b) => a.order - b.order),
    [data.skills],
  );

  const groupedCategories = useMemo(() => {
    const activeCats = CATEGORIES.filter((c): c is SkillCategory => c !== 'All');
    if (selectedCategory !== 'All') {
      return [selectedCategory];
    }
    return activeCats.filter((cat) => visibleSkills.some((s) => s.category === cat));
  }, [selectedCategory, visibleSkills]);

  if (!data.settings.sectionVisibility.skills) return null;

  return (
    <section id="skills" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Capabilities"
          title="Skills &"
          highlight="Technologies"
          subtitle="Tools, platforms, and engineering capabilities I use across client websites, funnels, and CRM automation workflows."
        />

        {/* Pill Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#FACC15] to-[var(--accent-primary)] text-[#0B0B0E] font-semibold shadow-lg'
                    : 'glass-surface !rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="space-y-6">
          {groupedCategories.map((category) => {
            const items = visibleSkills.filter((s) => s.category === category);
            if (items.length === 0) return null;
            return (
              <GlassCard key={category} hoverEffect={false} padding="p-6 sm:p-7">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <h3 className="font-heading text-lg sm:text-xl font-semibold text-[var(--accent-primary)]">
                    {category}
                  </h3>
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/[0.04] border border-[var(--glass-border)] text-[var(--text-secondary)]">
                    {items.length} {items.length === 1 ? 'skill' : 'skills'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {items.map((skill, idx) => (
                    <SkillCard key={skill.id} skill={skill} index={idx} />
                  ))}
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </section>
  );
};

import React from 'react';
import { ExperienceTimeline } from '../components/ExperienceTimeline';
import { SectionHeading } from '../components/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';

export const ExperienceSection: React.FC = () => {
  const { data } = usePortfolio();

  if (!data.settings.sectionVisibility.experience) return null;

  const visibleExperience = [...data.experience]
    .filter((e) => e.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <section id="experience" className="py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Career Journey"
          title="Work"
          highlight="Experience"
          subtitle="Hands-on experience building WordPress ecosystems, GoHighLevel funnels, and end-to-end CRM automations."
        />

        <ExperienceTimeline items={visibleExperience} />
      </div>
    </section>
  );
};

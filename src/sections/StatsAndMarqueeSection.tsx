import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface StatsAndMarqueeSectionProps {
  onNavigateTarget: (href: string) => void;
}

const CountUpNumber: React.FC<{ target: number; suffix?: string }> = ({ target, suffix = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let current = 0;
    const steps = 36;
    const stepTime = 26;
    const inc = target / steps;

    const timer = window.setInterval(() => {
      current += inc;
      if (current >= target) {
        setVal(target);
        window.clearInterval(timer);
      } else {
        setVal(Math.floor(current));
      }
    }, stepTime);

    return () => window.clearInterval(timer);
  }, [inView, target]);

  return (
    <span ref={ref} className="font-poster text-5xl sm:text-6xl gold-type leading-none">
      {val}
      {suffix}
    </span>
  );
};

export const StatsAndMarqueeSection: React.FC<StatsAndMarqueeSectionProps> = ({
  onNavigateTarget,
}) => {
  const { data } = usePortfolio();

  const visibleProjectsCount = useMemo(
    () => data.projects.filter((p) => p.visible).length,
    [data.projects],
  );

  const activeCategoriesCount = useMemo(() => {
    const visibleSkills = data.skills.filter((s) => s.visible);
    return new Set(visibleSkills.map((s) => s.category)).size;
  }, [data.skills]);

  if (!data.settings.sectionVisibility.stats) return null;

  const stats = [
    { value: 30, suffix: '+', label: 'Funnels & landing pages delivered' },
    { value: visibleProjectsCount, suffix: '', label: 'Featured live platforms' },
    { value: 2, suffix: '+', label: 'Years client development' },
    { value: activeCategoriesCount, suffix: '', label: 'Core technical domains' },
  ];

  const marqueeWords = data.marqueeItems.length > 0
    ? data.marqueeItems
    : ['GOHIGHLEVEL FUNNELS', 'WORDPRESS & WOOCOMMERCE', 'CRM WORKFLOWS', 'API INTEGRATIONS'];

  return (
    <section
      aria-label="Key numbers and capabilities marquee"
      className="relative bg-[#070605] border-t border-b border-white/[0.08] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        {/* 4-Column Number Stack with vertical hairline dividers */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.09]">
          {stats.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="py-5 lg:py-2 px-4 sm:px-6 text-center flex flex-col items-center justify-center"
            >
              <CountUpNumber target={item.value} suffix={item.suffix} />
              <p className="mt-2.5 text-xs sm:text-sm text-[var(--text-secondary)] font-medium">
                {item.label}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Sub-bar */}
        <div className="mt-10 pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-[var(--text-secondary)]">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
            <span>
              Currently {data.about.currentPosition} at {data.about.currentCompany}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTarget('#experience')}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-[#e5a220]/40 bg-[#15110c] text-xs sm:text-sm font-medium text-[#f2c25a] hover:bg-[#e5a220]/15 transition-colors cursor-pointer"
          >
            <span>Explore career timeline</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Continuous Bold Poster Marquee Strip */}
      <div className="border-t border-white/[0.08] bg-[#0b0907] py-4 overflow-hidden select-none">
        <div className="marquee-track flex items-center gap-6">
          {[...marqueeWords, ...marqueeWords].map((word, idx) => (
            <div key={`${word}-${idx}`} className="inline-flex items-center gap-6 shrink-0">
              <span className="font-poster text-xl sm:text-2xl tracking-wide text-[#f6f1e7]/90">
                {word}
              </span>
              <span className="font-poster text-2xl text-[var(--accent-primary)]">*</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

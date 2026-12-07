import React from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { usePortfolio } from '../context/PortfolioContext';

export const AmbientBackground: React.FC = () => {
  const { data } = usePortfolio();
  const prefersReduced = useReducedMotion();
  const intensity = data.theme.animationIntensity;
  const shouldAnimate = !prefersReduced && intensity !== 'minimal';

  const { scrollYProgress } = useScroll();
  const glowY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const glowX = useTransform(scrollYProgress, [0, 1], [0, 60]);

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Subtle film grain texture */}
      <div className="absolute inset-0 grain-overlay" />

      {/* Warm Amber Atmospheric Backlight */}
      <motion.div
        animate={
          shouldAnimate
            ? {
                scale: [1, 1.06, 0.98, 1],
                opacity: [0.32, 0.4, 0.32],
              }
            : undefined
        }
        transition={{ duration: intensity === 'dynamic' ? 12 : 20, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 right-[-8%] w-[640px] h-[640px] rounded-full blur-[150px] opacity-35"
        style={{
          background:
            'radial-gradient(circle, var(--accent-primary) 0%, #2b1a09 55%, transparent 78%)',
          ...(shouldAnimate ? { y: glowY, x: glowX } : {}),
        }}
      />

      {/* Secondary warm umber bottom glow */}
      <motion.div
        animate={
          shouldAnimate
            ? {
                x: [0, 22, -14, 0],
                y: [0, -16, 12, 0],
              }
            : undefined
        }
        transition={{ duration: intensity === 'dynamic' ? 16 : 26, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[48%] -left-40 w-[520px] h-[520px] rounded-full blur-[160px] opacity-[0.16]"
        style={{ background: 'var(--accent-primary)' }}
      />
    </div>
  );
};

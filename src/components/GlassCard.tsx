import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  hoverEffect?: boolean;
  className?: string;
  padding?: string;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  hoverEffect = true,
  className = '',
  padding = 'p-6',
  ...rest
}) => {
  return (
    <motion.div
      whileHover={
        hoverEffect
          ? {
              y: -3,
              transition: { duration: 0.22, ease: 'easeOut' },
            }
          : undefined
      }
      className={`glass-surface relative overflow-hidden transition-all duration-300 ${
        hoverEffect
          ? 'hover:border-[color-mix(in_srgb,var(--accent-primary)_40%,transparent)] hover:shadow-[0_18px_45px_-18px_rgba(245,184,0,0.18)]'
          : ''
      } ${padding} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

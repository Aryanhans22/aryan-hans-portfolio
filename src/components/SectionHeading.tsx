import React from 'react';
import { motion } from 'framer-motion';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  highlight?: string;
  subtitle?: string;
  align?: 'left' | 'center';
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  highlight,
  subtitle,
  align = 'left',
}) => {
  const alignment = align === 'center' ? 'text-center mx-auto items-center' : 'text-left items-start';

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`flex flex-col max-w-3xl mb-12 ${alignment}`}
    >
      <span className="label-pill mb-4">{eyebrow}</span>
      <h2 className="font-heading text-4xl sm:text-5xl lg:text-[3.35rem] tracking-tight text-[var(--text-primary)] leading-[1.03]">
        {title}{' '}
        {highlight && <em className="italic text-[#eba723]">{highlight}</em>}
      </h2>
      {subtitle && (
        <p className="mt-4 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-2xl">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
};

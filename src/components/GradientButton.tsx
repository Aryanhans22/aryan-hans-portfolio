import React from 'react';
import { motion } from 'framer-motion';

interface GradientButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  href?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  target?: string;
  rel?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

export const GradientButton: React.FC<GradientButtonProps> = ({
  children,
  variant = 'primary',
  href,
  onClick,
  type = 'button',
  className = '',
  target,
  rel,
  disabled = false,
  ariaLabel,
}) => {
  const baseStyles =
    'group relative inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-250 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none overflow-hidden';

  const variantStyles = {
    primary:
      'btn-primary-sheen text-[#0d0b09] shadow-[inset_0_1px_rgba(255,255,255,0.45),0_10px_30px_-8px_rgba(229,162,32,0.5)] hover:shadow-[inset_0_1px_rgba(255,255,255,0.55),0_16px_42px_-10px_rgba(229,162,32,0.72)]',
    secondary:
      'glass-surface !rounded-full text-[var(--text-primary)] hover:border-[color-mix(in_srgb,var(--accent-primary)_48%,transparent)] hover:bg-white/10',
    ghost:
      'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5',
  };

  const innerContent = (
    <>
      {variant === 'primary' && (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#f2b93b] via-[var(--accent-primary)] to-[#d68f0c] transition-transform duration-300 group-hover:scale-105"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );

  if (href) {
    return (
      <motion.a
        whileHover={{ y: -1.5 }}
        whileTap={{ scale: 0.98 }}
        href={href}
        target={target}
        rel={rel}
        aria-label={ariaLabel}
        className={`${baseStyles} ${variantStyles[variant]} ${className}`}
      >
        {innerContent}
      </motion.a>
    );
  }

  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1.5 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`${baseStyles} ${variantStyles[variant]} ${className}`}
    >
      {innerContent}
    </motion.button>
  );
};

import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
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
    <div
      className={`glass-surface relative overflow-hidden transition-[transform,border-color,box-shadow] duration-200 ease-out ${
        hoverEffect
          ? 'hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--accent-primary)_40%,transparent)] hover:shadow-[0_18px_40px_-18px_rgba(245,184,0,0.18)]'
          : ''
      } ${padding} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

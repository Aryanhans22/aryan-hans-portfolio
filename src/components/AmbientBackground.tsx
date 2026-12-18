import React from 'react';

export const AmbientBackground: React.FC = () => {
  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Subtle lightweight background grain */}
      <div className="absolute inset-0 grain-overlay opacity-75" />

      {/* Warm Amber Atmospheric Backlight (static soft radial gradients avoid scroll/blur repaint cost) */}
      <div
        className="absolute -top-32 right-[-10%] w-[680px] h-[680px] rounded-full opacity-35"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--accent-primary) 55%, transparent) 0%, rgba(43, 26, 9, 0.45) 42%, transparent 72%)',
        }}
      />

      {/* Secondary warm umber ambient glow */}
      <div
        className="absolute top-[45%] -left-44 w-[580px] h-[580px] rounded-full opacity-20"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--accent-primary) 45%, transparent) 0%, rgba(43, 26, 9, 0.28) 45%, transparent 72%)',
        }}
      />
    </div>
  );
};

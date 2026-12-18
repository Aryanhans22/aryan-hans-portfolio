import React from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { triggerResumeDownload } from '../utils/fileUtils';

interface FinalCtaSectionProps {
  onNavigateTarget: (href: string) => void;
}

export const FinalCtaSection: React.FC<FinalCtaSectionProps> = ({ onNavigateTarget }) => {
  const { data, resolveMediaUrl } = usePortfolio();
  const [imgFallback, setImgFallback] = React.useState(false);

  React.useEffect(() => {
    setImgFallback(false);
  }, [data.hero.profileImageId]);

  if (!data.settings.sectionVisibility.finalCta) return null;

  const portraitUrl = imgFallback
    ? '/images/profile-avatar.svg'
    : resolveMediaUrl(data.hero.profileImageId, '/images/aryan-hero.webp');

  return (
    <section
      aria-label="Start a project call to action"
      className="relative cta-amber-burst py-24 sm:py-32 overflow-hidden mt-8"
    >
      <div aria-hidden="true" className="absolute inset-0 grain-overlay grain-light" />

      {/* Subtle Concentric Geometric Rings behind Portrait */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full border border-[#0d0b09]/10 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full border border-[#0d0b09]/15 pointer-events-none"
      />

      <div
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
      >
        <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-[#0d0b09]/40 shadow-2xl mx-auto mb-7 bg-[#0d0b09]">
          <img
            src={portraitUrl}
            alt={data.settings.siteName}
            width={720}
            height={900}
            loading="lazy"
            decoding="async"
            onError={() => setImgFallback(true)}
            className="w-full h-full object-cover object-top"
          />
        </div>

        <h2 className="font-heading text-4xl sm:text-5xl lg:text-[3.75rem] tracking-tight leading-[1.03] text-[#0d0b09] max-w-3xl mx-auto">
          Your next growth system{' '}
          <em className="italic text-[#8f5f0a]">starts when you do.</em>
        </h2>

        <p className="mt-4 text-sm sm:text-base text-[#2a1b07] max-w-xl mx-auto leading-relaxed">
          Need a GoHighLevel funnel, WordPress build, WooCommerce store, or CRM workflow? Let&apos;s build something meaningful.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigateTarget('#contact')}
            className="btn-ink pl-7 pr-2 py-2 text-base"
          >
            <span>Start a Project</span>
            <span className="btn-arrow w-10 h-10 rounded-full bg-[#070605] border border-white/10 flex items-center justify-center text-[#e5a220]">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => triggerResumeDownload(data.resume.fileUrl, data.resume.fileName)}
            className="btn-glass-light px-6 py-3.5 text-sm"
          >
            <Download className="w-4 h-4" />
            <span>{data.resume.downloadButtonLabel}</span>
          </button>
        </div>

        <p className="mt-4 text-xs font-medium text-[#4d3307]">
          Direct response · {data.contact.email} · {data.contact.phone}
        </p>
      </div>
    </section>
  );
};

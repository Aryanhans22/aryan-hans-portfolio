import React, { useState } from 'react';
import { ExternalLink, Monitor, RefreshCw, Smartphone, Tablet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GlassCard } from '../../components/GlassCard';
import { usePortfolio } from '../../context/PortfolioContext';

type ViewportSize = 'desktop' | 'tablet' | 'mobile';

export const PreviewWebsiteModule: React.FC = () => {
  const { data } = usePortfolio();
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [reloadNonce, setReloadNonce] = useState(0);

  const widthClass =
    viewport === 'desktop'
      ? 'w-full'
      : viewport === 'tablet'
        ? 'w-[768px] max-w-full'
        : 'w-[390px] max-w-full';

  return (
    <div className="space-y-4">
      <GlassCard hoverEffect={false} padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                viewport === 'desktop'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'glass-surface text-[var(--text-secondary)]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                viewport === 'tablet'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'glass-surface text-[var(--text-secondary)]'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              Tablet
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                viewport === 'mobile'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'glass-surface text-[var(--text-secondary)]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobile
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-surface text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Preview
            </button>
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FACC15] to-[var(--accent-primary)] text-[#0B0B0E] text-xs font-semibold"
            >
              <span>Open Fullscreen</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </GlassCard>

      <div className="flex justify-center">
        <div
          className={`${widthClass} transition-all duration-300 rounded-2xl overflow-hidden border border-[var(--glass-border)] shadow-2xl bg-[#0B0B0E] h-[72vh]`}
        >
          <iframe
            key={`${data.lastSavedAt}-${reloadNonce}`}
            title="Live Portfolio Preview"
            src="/"
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
};

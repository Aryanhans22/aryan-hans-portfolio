import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Calendar, Eye, MousePointerClick, Star } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { ProjectItem } from '../types/portfolio';
import { isValidUrl } from '../utils/fileUtils';
import { GlassCard } from './GlassCard';

interface ProjectCardProps {
  project: ProjectItem;
  index: number;
  onSelect: (project: ProjectItem) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, index, onSelect }) => {
  const { resolveMediaUrl } = usePortfolio();
  const imageUrl = resolveMediaUrl(project.imageId, '/images/project-etech.svg');
  const hasPrimaryUrl = isValidUrl(project.liveUrl);
  const prefersReduced = useReducedMotion();

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [scrollDistance, setScrollDistance] = useState(0);
  const [imgFallback, setImgFallback] = useState(false);

  useEffect(() => {
    setImgFallback(false);
  }, [imageUrl]);

  const measureScroll = useCallback(() => {
    const container = containerRef.current;
    const img = imgRef.current;
    if (!container || !img || !img.naturalWidth || !img.naturalHeight) {
      setScrollDistance(0);
      return;
    }

    // Standard 16:10 captures do not need forced layout reflow or scroll panning
    if (img.naturalHeight / img.naturalWidth <= 0.68) {
      setScrollDistance(0);
      return;
    }

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    if (containerWidth <= 0 || containerHeight <= 0) return;

    const renderedHeight = containerWidth * (img.naturalHeight / img.naturalWidth);
    const extra = Math.round(renderedHeight - containerHeight);
    setScrollDistance(extra > 8 ? extra : 0);
  }, []);

  useEffect(() => {
    if (imgRef.current?.complete) {
      measureScroll();
    }
  }, [imageUrl, measureScroll]);

  const isScrollable = scrollDistance > 0 && !prefersReduced;
  // Scroll speed ~260px/s down (readable pace), snappy 0.85s return back to hero on mouse leave
  const scrollDownDuration = Math.min(11, Math.max(2.4, scrollDistance / 260));
  const resolvedSrc = imgFallback ? '/images/project-etech.svg' : imageUrl;

  return (
    <div className="h-full">
      <GlassCard padding="p-0" className="h-full flex flex-col group">
        {/* Preview Thumbnail — shows hero/top by default; smoothly scrolls full LP on hover */}
        <div
          ref={containerRef}
          onClick={() => onSelect(project)}
          onMouseEnter={() => {
            measureScroll();
            setIsHovered(true);
          }}
          onMouseLeave={() => setIsHovered(false)}
          onFocus={() => {
            measureScroll();
            setIsHovered(true);
          }}
          onBlur={() => setIsHovered(false)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(project);
            }
          }}
          aria-label={`View details for ${project.title}`}
          className="relative aspect-[16/10] w-full overflow-hidden bg-[#12100d] border-b border-[var(--glass-border)] cursor-pointer"
        >
          <img
            ref={imgRef}
            src={resolvedSrc}
            alt={`${project.title} preview`}
            width={960}
            height={600}
            loading="eager"
            decoding="async"
            fetchPriority={index < 3 ? 'auto' : 'low'}
            onLoad={measureScroll}
            onError={() => setImgFallback(true)}
            style={
              isScrollable
                ? {
                    transform: `translate3d(0, ${isHovered ? -scrollDistance : 0}px, 0)`,
                    transitionProperty: 'transform',
                    transitionDuration: isHovered ? `${scrollDownDuration}s` : '0.85s',
                    transitionTimingFunction: isHovered
                      ? 'cubic-bezier(0.25, 0.1, 0.25, 1)'
                      : 'cubic-bezier(0.22, 1, 0.36, 1)',
                  }
                : undefined
            }
            className={
              isScrollable
                ? 'w-full h-auto block will-change-transform'
                : 'w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105'
            }
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0E]/80 via-transparent to-transparent opacity-60 group-hover:opacity-25 transition-opacity" />

          {/* Category & Featured badges */}
          <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#0B0B0E]/85 backdrop-blur-md text-[var(--text-primary)] border border-white/15">
              {project.category}
            </span>
            {project.featured && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0B0B0E]/85 backdrop-blur-md text-[#FDE047] border border-[var(--accent-primary)]/50 shadow-sm">
                <Star className="w-3 h-3 fill-current" />
                Featured
              </span>
            )}
          </div>

          {/* Subtle full-page scroll hint when a tall LP screenshot is loaded */}
          {isScrollable && (
            <div
              className={`pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium bg-[#0B0B0E]/85 backdrop-blur-md text-[#FDE047] border border-[var(--accent-primary)]/35 transition-opacity duration-300 ${
                isHovered ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <MousePointerClick className="w-3 h-3" />
              <span>Hover to scroll full page</span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col flex-1">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mb-2">
            <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>{project.date}</span>
          </div>

          <h3 className="font-heading text-xl font-bold text-[var(--accent-primary)] group-hover:text-[#FDE047] transition-colors">
            {project.title}
          </h3>

          <p className="mt-2.5 text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3 flex-1">
            {project.shortDescription}
          </p>

          {/* Tech Stack */}
          <div className="flex flex-wrap gap-1.5 mt-4">
            {project.technologies.map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/[0.04] text-[var(--text-secondary)] border border-[var(--glass-border)]"
              >
                {tech}
              </span>
            ))}
          </div>

          {/* Actions */}
          <div className="mt-6 pt-4 border-t border-[var(--glass-border)] flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelect(project)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.04] border border-white/10 text-[var(--text-primary)] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>View Details</span>
            </button>

            {hasPrimaryUrl ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-[#FACC15] to-[var(--accent-primary)] text-[#0B0B0E] shadow-md hover:opacity-95 transition-opacity"
              >
                <span>View Live Website</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(project)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.04] text-[var(--text-secondary)] border border-[var(--glass-border)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span>Case Summary</span>
              </button>
            )}
          </div>
        </div>
      </GlassCard>
    </div>
  );
};

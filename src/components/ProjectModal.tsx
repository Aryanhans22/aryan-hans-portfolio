import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Calendar, CheckCircle2, Layers } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { ProjectItem } from '../types/portfolio';
import { isValidUrl } from '../utils/fileUtils';
import { GradientButton } from './GradientButton';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  const { resolveMediaUrl } = usePortfolio();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (project) {
      window.addEventListener('keydown', onKey);
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 18 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="studio-frame relative max-w-3xl w-full overflow-hidden my-8"
          >
            {/* Subtle amber top-right backlight inside modal */}
            <div
              aria-hidden="true"
              className="absolute -top-20 -right-16 w-80 h-80 rounded-full blur-[90px] opacity-35 pointer-events-none"
              style={{ background: 'radial-gradient(circle, var(--accent-secondary), transparent 70%)' }}
            />

            {/* Top Editorial Back Bar (inspired by screenshot 3) */}
            <div className="relative z-10 px-6 sm:px-8 pt-6 pb-4 flex items-center justify-between gap-4 border-b border-white/[0.08]">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Back to Projects</span>
              </button>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-white/[0.04] border border-white/10 text-[var(--text-secondary)]">
                <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                {project.date}
              </span>
            </div>

            {/* Framed Project Showcase Image — supports scrolling tall full-page screenshots */}
            <div className="relative z-10 px-6 sm:px-8 pt-6">
              <div
                data-lenis-prevent
                className="rounded-2xl overflow-y-auto overflow-x-hidden border border-white/10 bg-[#0A0A0D] max-h-[420px] aspect-[16/9]"
              >
                <img
                  src={resolveMediaUrl(project.imageId, '/images/project-etech.svg')}
                  alt={project.title}
                  width={960}
                  height={600}
                  decoding="async"
                  onError={(e) => {
                    if (!e.currentTarget.dataset.fallbackApplied) {
                      e.currentTarget.dataset.fallbackApplied = '1';
                      e.currentTarget.src = '/images/project-etech.svg';
                    }
                  }}
                  className="w-full h-auto min-h-full block object-cover object-top"
                />
              </div>
            </div>

            {/* Content */}
            <div className="relative z-10 p-6 sm:p-8">
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                {project.category}
              </p>
              <h3
                id="project-modal-title"
                className="font-heading text-2xl sm:text-3xl font-bold text-[var(--accent-primary)] mt-1"
              >
                {project.title}
              </h3>

              <div className="mt-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] mb-2">
                  About The Project
                </h4>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {project.fullDescription}
                </p>
              </div>

              {project.highlights.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)] mb-3 flex items-center gap-2">
                    <Layers className="w-4 h-4" />
                    Deliverables &amp; Scope
                  </h4>
                  <ul className="grid sm:grid-cols-2 gap-2.5">
                    {project.highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-[var(--text-primary)] bg-white/[0.03] border border-white/[0.08] rounded-xl p-3"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Technologies */}
              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
                  Technologies Used
                </p>
                <div className="flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-white/[0.05] text-[var(--text-primary)] border border-white/10"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="mt-8 pt-5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-3">
                  {isValidUrl(project.liveUrl) && (
                    <GradientButton
                      variant="primary"
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>View Live Website</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </GradientButton>
                  )}
                  {project.secondaryUrl && isValidUrl(project.secondaryUrl) && (
                    <GradientButton
                      variant="secondary"
                      href={project.secondaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Companion Site</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </GradientButton>
                  )}
                </div>
                <GradientButton variant="ghost" onClick={onClose}>
                  Close
                </GradientButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

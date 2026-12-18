import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Globe, Layers, Rocket, Search } from 'lucide-react';
import { ProjectCard } from '../components/ProjectCard';
import { SectionHeading } from '../components/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';
import { ProjectItem } from '../types/portfolio';
import {
  PROJECT_FILTER_CATEGORIES,
  ProjectFilterOption,
  resolveProjectFilterGroup,
} from '../utils/fileUtils';

const ProjectModal = lazy(() =>
  import('../components/ProjectModal').then((mod) => ({ default: mod.ProjectModal })),
);

interface ProjectSubGridProps {
  id?: string;
  title: string;
  subtitle: string;
  count: number;
  icon: React.ReactNode;
  items: ProjectItem[];
  onSelect: (project: ProjectItem) => void;
}

const ProjectSubGrid: React.FC<ProjectSubGridProps> = ({
  id,
  title,
  subtitle,
  count,
  icon,
  items,
  onSelect,
}) => (
  <div id={id} className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/30 flex items-center justify-center text-[var(--accent-primary)]">
          {icon}
        </div>
        <div>
          <h3 className="font-heading text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            {title}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{subtitle}</p>
        </div>
      </div>
      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/[0.04] border border-white/10 text-[var(--accent-primary)]">
        {count} {count === 1 ? 'Project' : 'Projects'}
      </span>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((project, idx) => (
        <ProjectCard key={project.id} project={project} index={idx} onSelect={onSelect} />
      ))}
    </div>
  </div>
);

export const ProjectsSection: React.FC = () => {
  const { data, resolveMediaUrl } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState<ProjectFilterOption>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);

  const visibleProjects = useMemo(
    () =>
      [...data.projects]
        .filter((p) => p.visible)
        .sort((a, b) => a.order - b.order),
    [data.projects],
  );

  // Warm below-the-fold project thumbnails in idle time after initial load so scroll reveals instantly
  useEffect(() => {
    const urls = visibleProjects
      .slice(3)
      .map((p) => resolveMediaUrl(p.imageId, '/images/project-etech.svg'))
      .filter(Boolean);
    if (urls.length === 0) return;

    let cancelled = false;
    let timerId = 0;

    const prefetchRemaining = () => {
      if (cancelled) return;
      for (const src of urls) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      }
    };

    const schedule = () => {
      timerId = window.setTimeout(() => {
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
        if (ric) {
          ric(prefetchRemaining, { timeout: 1200 });
        } else {
          prefetchRemaining();
        }
      }, 650);
    };

    if (document.readyState === 'complete') {
      schedule();
    } else {
      window.addEventListener('load', schedule, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', schedule);
      if (timerId) window.clearTimeout(timerId);
    };
  }, [visibleProjects, resolveMediaUrl]);

  const categoryCounts = useMemo(() => {
    let websites = 0;
    let funnels = 0;
    for (const p of visibleProjects) {
      if (resolveProjectFilterGroup(p) === 'Websites') websites += 1;
      else funnels += 1;
    }
    return {
      All: visibleProjects.length,
      Websites: websites,
      'Funnel & Landing Pages': funnels,
    };
  }, [visibleProjects]);

  const filteredProjects = useMemo(() => {
    return visibleProjects.filter((p) => {
      const matchesCategory =
        selectedCategory === 'All'
          ? true
          : resolveProjectFilterGroup(p) === selectedCategory;

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.liveUrl.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [visibleProjects, selectedCategory, searchQuery]);

  const filteredWebsites = useMemo(
    () => filteredProjects.filter((p) => resolveProjectFilterGroup(p) === 'Websites'),
    [filteredProjects],
  );

  const filteredLandingPages = useMemo(
    () =>
      filteredProjects.filter((p) => resolveProjectFilterGroup(p) === 'Funnel & Landing Pages'),
    [filteredProjects],
  );

  if (!data.settings.sectionVisibility.projects) return null;

  return (
    <section id="projects" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Selected Work"
          title="Featured"
          highlight="Projects"
          subtitle="Real client websites, e-commerce platforms, booking portals, and GoHighLevel & WordPress conversion landing pages delivered across multiple industries."
        />

        {/* Highlight Banner + Search/Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full glass-surface self-start">
            <Layers className="w-4 h-4 text-[var(--accent-primary)]" />
            <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">
              30+ funnels and landing pages delivered
            </span>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name, domain or stack..."
              aria-label="Filter projects"
              className="w-full pl-10 pr-4 py-2.5 rounded-full glass-surface text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

        {/* Category Pills (Strictly 3 Tabs: All, Websites, Funnel & Landing Pages) */}
        <div className="flex flex-wrap gap-2 mb-10">
          {PROJECT_FILTER_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#FACC15] to-[var(--accent-primary)] text-[#0B0B0E] font-semibold shadow-md'
                    : 'glass-surface !rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-black/15 text-[#0B0B0E]' : 'bg-white/[0.06] text-[var(--text-secondary)]'
                  }`}
                >
                  {categoryCounts[cat]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sectioned Projects & Landing Pages Display */}
        {filteredProjects.length > 0 ? (
          <div className="space-y-16">
            {[
              {
                key: 'Websites' as const,
                id: 'websites',
                title: 'Websites',
                subtitle:
                  'Full multi-page websites, client portals, e-commerce stores & CRM hubs built on GoHighLevel and WordPress.',
                icon: <Globe className="w-5 h-5" />,
                items: filteredWebsites,
              },
              {
                key: 'Funnel & Landing Pages' as const,
                id: 'landing-pages',
                title: 'Funnel & Landing Pages',
                subtitle:
                  'Conversion-focused webinar, VSL, workshop, seminar & lead-generation pages crafted on GoHighLevel and WordPress.',
                icon: <Rocket className="w-5 h-5" />,
                items: filteredLandingPages,
              },
            ]
              .filter((sec) => (selectedCategory === 'All' || selectedCategory === sec.key) && sec.items.length > 0)
              .map((sec) => (
                <ProjectSubGrid
                  key={sec.key}
                  id={sec.id}
                  title={sec.title}
                  subtitle={sec.subtitle}
                  count={sec.items.length}
                  icon={sec.icon}
                  items={sec.items}
                  onSelect={setActiveProject}
                />
              ))}
          </div>
        ) : (
          <div className="glass-surface rounded-3xl p-10 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No projects match your current filter. Try clearing the search query.
            </p>
          </div>
        )}
      </div>

      <Suspense fallback={null}>
        <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} />
      </Suspense>
    </section>
  );
};

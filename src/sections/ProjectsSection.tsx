import React, { useMemo, useState } from 'react';
import { Layers, Search } from 'lucide-react';
import { ProjectCard } from '../components/ProjectCard';
import { ProjectModal } from '../components/ProjectModal';
import { SectionHeading } from '../components/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';
import { ProjectItem } from '../types/portfolio';

export const ProjectsSection: React.FC = () => {
  const { data } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);

  const visibleProjects = useMemo(
    () =>
      [...data.projects]
        .filter((p) => p.visible)
        .sort((a, b) => a.order - b.order),
    [data.projects],
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(visibleProjects.map((p) => p.category)));
    return ['All', 'Featured', ...unique];
  }, [visibleProjects]);

  const filteredProjects = useMemo(() => {
    return visibleProjects.filter((p) => {
      const matchesCategory =
        selectedCategory === 'All'
          ? true
          : selectedCategory === 'Featured'
            ? p.featured
            : p.category === selectedCategory;

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [visibleProjects, selectedCategory, searchQuery]);

  if (!data.settings.sectionVisibility.projects) return null;

  return (
    <section id="projects" className="py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Selected Work"
          title="Featured"
          highlight="Projects"
          subtitle="Real client websites, e-commerce platforms, booking portals, and GoHighLevel funnels delivered across multiple industries."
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
              placeholder="Filter by name or stack..."
              aria-label="Filter projects"
              className="w-full pl-10 pr-4 py-2.5 rounded-full glass-surface text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-10">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#FACC15] to-[var(--accent-primary)] text-[#0B0B0E] font-semibold shadow-md'
                    : 'glass-surface !rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        {filteredProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project, idx) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={idx}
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

      <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} />
    </section>
  );
};

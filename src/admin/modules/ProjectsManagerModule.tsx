import React, { useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Image as ImageIcon, Plus, Star, Trash2 } from 'lucide-react';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { ProjectFilterGroup, ProjectItem } from '../../types/portfolio';
import { generateId, resolveProjectFilterGroup } from '../../utils/fileUtils';
import { AdminDataTable, TableColumn } from '../components/AdminDataTable';
import {
  ADMIN_INPUT_CLASS,
  AdminField,
  AdminToggle,
  ReorderButtons,
  moveArrayItem,
} from '../components/AdminFormHelpers';
import { AdminModal } from '../components/AdminModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MediaPickerModal } from '../components/MediaPickerModal';

export const ProjectsManagerModule: React.FC = () => {
  const { data, updatePortfolio, resolveMediaUrl, addToast } = usePortfolio();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [techText, setTechText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [deleting, setDeleting] = useState<ProjectItem | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const sorted = useMemo(
    () => [...data.projects].sort((a, b) => a.order - b.order),
    [data.projects],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q)),
    );
  }, [sorted, search]);

  const openModal = (project?: ProjectItem) => {
    if (project) {
      setIsNew(false);
      setEditing({
        ...project,
        filterGroup: resolveProjectFilterGroup(project),
      });
      setTechText(project.technologies.join(', '));
      setHighlightsText(project.highlights.join('\n'));
    } else {
      setIsNew(true);
      const fallbackImageId =
        data.media.find((m) => m.category === 'project')?.id ??
        data.media[0]?.id ??
        'media-proj-etech';
      setEditing({
        id: generateId('proj'),
        title: '',
        category: '',
        filterGroup: undefined,
        date: '',
        technologies: [],
        liveUrl: '',
        secondaryUrl: '',
        shortDescription: '',
        fullDescription: '',
        highlights: [],
        imageId: fallbackImageId,
        featured: true,
        visible: true,
        order: sorted.length + 1,
      });
      setTechText('WordPress, Elementor');
      setHighlightsText('');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;

    const technologies = techText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const highlights = highlightsText
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean);

    const finalized: ProjectItem = {
      ...editing,
      title: editing.title.trim(),
      filterGroup: resolveProjectFilterGroup(editing),
      technologies,
      highlights,
      fullDescription: editing.fullDescription.trim() || editing.shortDescription.trim(),
    };

    const ok = updatePortfolio(
      (prev) => ({
        ...prev,
        projects: isNew
          ? [...prev.projects, finalized]
          : prev.projects.map((p) => (p.id === finalized.id ? finalized : p)),
      }),
      {
        module: 'Project Manager',
        action: `${isNew ? 'Added' : 'Updated'} project "${finalized.title}"`,
      },
    );

    if (ok) {
      addToast({ type: 'success', title: isNew ? 'Project Added' : 'Project Updated' });
      setEditing(null);
    }
  };

  const handleReorder = (id: string, dir: -1 | 1) => {
    const idx = sorted.findIndex((p) => p.id === id);
    const reordered = moveArrayItem(sorted, idx, idx + dir).map((p, i) => ({
      ...p,
      order: i + 1,
    }));
    updatePortfolio(
      (prev) => ({ ...prev, projects: reordered }),
      { module: 'Project Manager', action: 'Reordered featured projects' },
    );
  };

  const toggleFlag = (project: ProjectItem, field: 'visible' | 'featured') => {
    updatePortfolio(
      (prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === project.id ? { ...p, [field]: !p[field] } : p,
        ),
      }),
      { module: 'Project Manager', action: `Updated ${field} for "${project.title}"` },
    );
  };

  const columns: TableColumn<ProjectItem>[] = [
    {
      key: 'title',
      header: 'Project',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <img
            src={resolveMediaUrl(row.imageId, '/images/project-etech.svg')}
            alt={row.title}
            className="w-14 h-9 rounded-lg object-cover object-top border border-[var(--glass-border)] shrink-0"
          />
          <div className="min-w-0">
            <p className="font-semibold text-[var(--text-primary)] truncate">{row.title}</p>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {resolveProjectFilterGroup(row)} · {row.category} · {row.date}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'tech',
      header: 'Stack',
      render: (row) => (
        <div className="flex flex-wrap gap-1 max-w-[220px]">
          {row.technologies.slice(0, 3).map((t) => (
            <span
              key={t}
              className="px-2 py-0.5 rounded-md text-[10px] bg-white/5 border border-[var(--glass-border)] text-[var(--text-secondary)]"
            >
              {t}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'featured',
      header: 'Featured',
      render: (row) => (
        <button
          type="button"
          onClick={() => toggleFlag(row, 'featured')}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
            row.featured
              ? 'bg-[var(--accent-primary)]/20 text-[#DDD6FE] border border-[var(--accent-primary)]/40'
              : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--glass-border)]'
          }`}
        >
          <Star className={`w-3 h-3 ${row.featured ? 'fill-current' : ''}`} />
          {row.featured ? 'Featured' : 'Standard'}
        </button>
      ),
    },
    {
      key: 'visible',
      header: 'Visibility',
      render: (row) => (
        <button
          type="button"
          onClick={() => toggleFlag(row, 'visible')}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
            row.visible
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
              : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--glass-border)]'
          }`}
        >
          {row.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          {row.visible ? 'Visible' : 'Hidden'}
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => {
        const globalIdx = sorted.findIndex((p) => p.id === row.id);
        return (
          <div className="flex items-center gap-2">
            <ReorderButtons
              index={globalIdx}
              total={sorted.length}
              onMoveUp={() => handleReorder(row.id, -1)}
              onMoveDown={() => handleReorder(row.id, 1)}
            />
            <button
              type="button"
              onClick={() => openModal(row)}
              aria-label={`Edit ${row.title}`}
              className="p-1.5 rounded-lg glass-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeleting(row)}
              aria-label={`Delete ${row.title}`}
              className="p-1.5 rounded-lg glass-surface text-rose-400 hover:bg-rose-500/15 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-secondary)]">
          Manage project showcases, live links, screenshots, and featured status.
        </p>
        <GradientButton variant="primary" onClick={() => openModal()}>
          <Plus className="w-4 h-4" />
          <span>Add Project</span>
        </GradientButton>
      </div>

      <AdminDataTable
        items={filtered}
        columns={columns}
        getRowKey={(r) => r.id}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search projects or technologies..."
      />

      <AdminModal
        open={Boolean(editing)}
        title={isNew ? 'Add Project' : `Edit ${editing?.title}`}
        onClose={() => setEditing(null)}
        maxWidth="max-w-3xl"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5">
                <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[var(--glass-border)] bg-[#0C101B]">
                  <img
                    src={resolveMediaUrl(editing.imageId, '/images/project-etech.svg')}
                    alt={editing.title || 'Project preview'}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="mt-2.5 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl glass-surface text-xs font-medium text-[var(--text-primary)] hover:bg-white/10 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-[var(--accent-secondary)]" />
                  <span>Select or Upload Screenshot</span>
                </button>
              </div>

              <div className="sm:col-span-7 space-y-3">
                <AdminField label="Project Name">
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>
                <div className="grid grid-cols-2 gap-3">
                  <AdminField label="Filter Category Tab">
                    <select
                      value={editing.filterGroup ?? resolveProjectFilterGroup(editing)}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          filterGroup: e.target.value as ProjectFilterGroup,
                        })
                      }
                      className={ADMIN_INPUT_CLASS}
                    >
                      <option value="Websites" className="bg-[#151C2B]">
                        Websites
                      </option>
                      <option value="Funnel & Landing Pages" className="bg-[#151C2B]">
                        Funnel &amp; Landing Pages
                      </option>
                    </select>
                  </AdminField>
                  <AdminField label="Card Badge / Label">
                    <input
                      type="text"
                      required
                      value={editing.category}
                      onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                      placeholder="e.g. Websites, Doctor's Website, Landing Page"
                      className={ADMIN_INPUT_CLASS}
                    />
                  </AdminField>
                </div>
                <AdminField label="Date">
                  <input
                    type="text"
                    value={editing.date}
                    onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>
                <AdminField label="Technologies (comma-separated)">
                  <input
                    type="text"
                    value={techText}
                    onChange={(e) => setTechText(e.target.value)}
                    placeholder="WordPress, GoHighLevel, API Integrations"
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <AdminField label="Live Website URL">
                <input
                  type="url"
                  value={editing.liveUrl}
                  onChange={(e) => setEditing({ ...editing, liveUrl: e.target.value })}
                  placeholder="https://example.com"
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Secondary URL (Optional)">
                <input
                  type="url"
                  value={editing.secondaryUrl ?? ''}
                  onChange={(e) => setEditing({ ...editing, secondaryUrl: e.target.value })}
                  placeholder="https://companion.example.com"
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>

            <AdminField label="Short Card Description">
              <textarea
                rows={2}
                required
                value={editing.shortDescription}
                onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField label="Detailed Description (Modal View)">
              <textarea
                rows={3}
                value={editing.fullDescription}
                onChange={(e) => setEditing({ ...editing, fullDescription: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField label="Key Deliverables (one per line)">
              <textarea
                rows={3}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <div className="grid sm:grid-cols-2 gap-3">
              <AdminToggle
                label="Mark as Featured"
                checked={editing.featured}
                onChange={(c) => setEditing({ ...editing, featured: c })}
              />
              <AdminToggle
                label="Visible on Website"
                checked={editing.visible}
                onChange={(c) => setEditing({ ...editing, visible: c })}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <GradientButton variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </GradientButton>
              <GradientButton type="submit" variant="primary">
                {isNew ? 'Create Project' : 'Save Project'}
              </GradientButton>
            </div>
          </form>
        )}
      </AdminModal>

      <MediaPickerModal
        open={pickerOpen}
        selectedId={editing?.imageId ?? ''}
        onSelect={(id) => editing && setEditing({ ...editing, imageId: id })}
        onClose={() => setPickerOpen(false)}
        defaultCategory="project"
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Project"
        message={`Are you sure you want to permanently delete "${deleting?.title}"?`}
        onConfirm={() => {
          if (!deleting) return;
          updatePortfolio(
            (prev) => ({
              ...prev,
              projects: prev.projects.filter((p) => p.id !== deleting.id),
            }),
            { module: 'Project Manager', action: `Deleted project "${deleting.title}"` },
          );
          addToast({ type: 'info', title: 'Project Deleted' });
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

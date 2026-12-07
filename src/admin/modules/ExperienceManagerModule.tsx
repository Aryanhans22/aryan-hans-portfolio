import React, { useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { ExperienceItem } from '../../types/portfolio';
import { generateId } from '../../utils/fileUtils';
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

export const ExperienceManagerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ExperienceItem | null>(null);
  const [respText, setRespText] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [deleting, setDeleting] = useState<ExperienceItem | null>(null);

  const sorted = useMemo(
    () => [...data.experience].sort((a, b) => a.order - b.order),
    [data.experience],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (e) =>
        e.role.toLowerCase().includes(q) ||
        e.company.toLowerCase().includes(q) ||
        e.period.toLowerCase().includes(q),
    );
  }, [sorted, search]);

  const openModal = (item?: ExperienceItem) => {
    if (item) {
      setIsNew(false);
      setEditing({ ...item });
      setRespText(item.responsibilities.join('\n'));
    } else {
      setIsNew(true);
      setEditing({
        id: generateId('exp'),
        role: '',
        company: '',
        location: '',
        period: '',
        isCurrent: false,
        responsibilities: [],
        visible: true,
        order: sorted.length + 1,
      });
      setRespText('');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.role.trim() || !editing.company.trim()) return;

    const parsedResponsibilities = respText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const finalized: ExperienceItem = {
      ...editing,
      role: editing.role.trim(),
      company: editing.company.trim(),
      responsibilities: parsedResponsibilities,
    };

    const ok = updatePortfolio(
      (prev) => ({
        ...prev,
        experience: isNew
          ? [...prev.experience, finalized]
          : prev.experience.map((item) => (item.id === finalized.id ? finalized : item)),
      }),
      {
        module: 'Experience Manager',
        action: `${isNew ? 'Added' : 'Updated'} experience at "${finalized.company}"`,
      },
    );

    if (ok) {
      addToast({ type: 'success', title: isNew ? 'Experience Added' : 'Experience Updated' });
      setEditing(null);
    }
  };

  const handleReorder = (id: string, direction: -1 | 1) => {
    const idx = sorted.findIndex((x) => x.id === id);
    const next = moveArrayItem(sorted, idx, idx + direction).map((x, i) => ({ ...x, order: i + 1 }));
    updatePortfolio(
      (prev) => ({ ...prev, experience: next }),
      { module: 'Experience Manager', action: 'Reordered experience timeline' },
    );
  };

  const toggleVisibility = (item: ExperienceItem) => {
    updatePortfolio(
      (prev) => ({
        ...prev,
        experience: prev.experience.map((x) =>
          x.id === item.id ? { ...x, visible: !x.visible } : x,
        ),
      }),
      { module: 'Experience Manager', action: `Toggled visibility for "${item.company}"` },
    );
  };

  const columns: TableColumn<ExperienceItem>[] = [
    {
      key: 'role',
      header: 'Role & Company',
      render: (row) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{row.role}</p>
          <p className="text-xs text-[var(--accent-secondary)]">{row.company}</p>
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Period',
      render: (row) => <span className="text-xs text-[var(--text-secondary)]">{row.period}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <button
          type="button"
          onClick={() => toggleVisibility(row)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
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
        const globalIdx = sorted.findIndex((x) => x.id === row.id);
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
              aria-label={`Edit ${row.company}`}
              className="p-1.5 rounded-lg glass-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeleting(row)}
              aria-label={`Delete ${row.company}`}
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
          Add, edit, delete, or reorder roles on your vertical timeline.
        </p>
        <GradientButton variant="primary" onClick={() => openModal()}>
          <Plus className="w-4 h-4" />
          <span>Add Experience</span>
        </GradientButton>
      </div>

      <AdminDataTable
        items={filtered}
        columns={columns}
        getRowKey={(r) => r.id}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search roles or companies..."
      />

      <AdminModal
        open={Boolean(editing)}
        title={isNew ? 'Add Experience Entry' : 'Edit Experience Entry'}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <AdminField label="Designation / Role">
                <input
                  type="text"
                  required
                  value={editing.role}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Company">
                <input
                  type="text"
                  required
                  value={editing.company}
                  onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Dates / Period">
                <input
                  type="text"
                  required
                  value={editing.period}
                  onChange={(e) => setEditing({ ...editing, period: e.target.value })}
                  placeholder="January 2026 – Present"
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Location (Optional)">
                <input
                  type="text"
                  value={editing.location ?? ''}
                  onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                  placeholder="Lucknow"
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>

            <AdminField
              label="Responsibilities"
              hint="Enter one responsibility bullet point per line."
            >
              <textarea
                rows={5}
                value={respText}
                onChange={(e) => setRespText(e.target.value)}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <div className="grid sm:grid-cols-2 gap-3">
              <AdminToggle
                label="Mark as Current Role"
                checked={editing.isCurrent}
                onChange={(c) => setEditing({ ...editing, isCurrent: c })}
              />
              <AdminToggle
                label="Visible on Timeline"
                checked={editing.visible}
                onChange={(c) => setEditing({ ...editing, visible: c })}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <GradientButton variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </GradientButton>
              <GradientButton type="submit" variant="primary">
                {isNew ? 'Add Entry' : 'Save Changes'}
              </GradientButton>
            </div>
          </form>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Experience Entry"
        message={`Remove "${deleting?.role}" at "${deleting?.company}" from your timeline?`}
        onConfirm={() => {
          if (!deleting) return;
          updatePortfolio(
            (prev) => ({
              ...prev,
              experience: prev.experience.filter((x) => x.id !== deleting.id),
            }),
            { module: 'Experience Manager', action: `Deleted "${deleting.company}" entry` },
          );
          addToast({ type: 'info', title: 'Experience Removed' });
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

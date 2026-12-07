import React, { useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { EducationItem } from '../../types/portfolio';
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

export const EducationManagerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [editing, setEditing] = useState<EducationItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleting, setDeleting] = useState<EducationItem | null>(null);
  const [languagesInput, setLanguagesInput] = useState(() => data.languages.join(', '));

  const sorted = useMemo(
    () => [...data.education].sort((a, b) => a.order - b.order),
    [data.education],
  );

  const openModal = (item?: EducationItem) => {
    if (item) {
      setIsNew(false);
      setEditing({ ...item });
    } else {
      setIsNew(true);
      setEditing({
        id: generateId('edu'),
        title: '',
        institution: '',
        location: '',
        period: '',
        type: 'certification',
        description: '',
        visible: true,
        order: sorted.length + 1,
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim() || !editing.institution.trim()) return;

    const ok = updatePortfolio(
      (prev) => ({
        ...prev,
        education: isNew
          ? [...prev.education, editing]
          : prev.education.map((x) => (x.id === editing.id ? editing : x)),
      }),
      {
        module: 'Education Manager',
        action: `${isNew ? 'Added' : 'Updated'} "${editing.title}"`,
      },
    );
    if (ok) {
      addToast({ type: 'success', title: isNew ? 'Entry Added' : 'Entry Updated' });
      setEditing(null);
    }
  };

  const handleSaveLanguages = () => {
    const langs = languagesInput
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);
    const ok = updatePortfolio(
      (prev) => ({ ...prev, languages: langs }),
      { module: 'Education Manager', action: 'Updated spoken languages list' },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Languages Updated' });
    }
  };

  const columns: TableColumn<EducationItem>[] = [
    {
      key: 'title',
      header: 'Degree / Certification',
      render: (row) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{row.title}</p>
          <p className="text-xs text-[var(--accent-secondary)]">{row.institution}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) => (
        <span className="px-2.5 py-1 rounded-lg text-xs uppercase bg-white/5 border border-[var(--glass-border)] text-[var(--text-secondary)]">
          {row.type}
        </span>
      ),
    },
    {
      key: 'period',
      header: 'Period',
      render: (row) => <span className="text-xs text-[var(--text-secondary)]">{row.period}</span>,
    },
    {
      key: 'visible',
      header: 'Status',
      render: (row) => (
        <button
          type="button"
          onClick={() =>
            updatePortfolio(
              (prev) => ({
                ...prev,
                education: prev.education.map((x) =>
                  x.id === row.id ? { ...x, visible: !x.visible } : x,
                ),
              }),
              { module: 'Education Manager', action: `Toggled visibility for "${row.title}"` },
            )
          }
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
      render: (row, idx) => (
        <div className="flex items-center gap-2">
          <ReorderButtons
            index={idx}
            total={sorted.length}
            onMoveUp={() =>
              updatePortfolio(
                (prev) => ({
                  ...prev,
                  education: moveArrayItem(sorted, idx, idx - 1).map((x, i) => ({
                    ...x,
                    order: i + 1,
                  })),
                }),
                { module: 'Education Manager', action: 'Reordered education entries' },
              )
            }
            onMoveDown={() =>
              updatePortfolio(
                (prev) => ({
                  ...prev,
                  education: moveArrayItem(sorted, idx, idx + 1).map((x, i) => ({
                    ...x,
                    order: i + 1,
                  })),
                }),
                { module: 'Education Manager', action: 'Reordered education entries' },
              )
            }
          />
          <button
            type="button"
            onClick={() => openModal(row)}
            className="p-1.5 rounded-lg glass-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(row)}
            className="p-1.5 rounded-lg glass-surface text-rose-400 hover:bg-rose-500/15 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-secondary)]">
          Manage degrees, certifications, and spoken languages.
        </p>
        <GradientButton variant="primary" onClick={() => openModal()}>
          <Plus className="w-4 h-4" />
          <span>Add Education / Cert</span>
        </GradientButton>
      </div>

      <AdminDataTable items={sorted} columns={columns} getRowKey={(r) => r.id} />

      <GlassCard hoverEffect={false}>
        <h3 className="font-heading text-base font-bold text-[var(--text-primary)] mb-3">
          Languages
        </h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={languagesInput}
            onChange={(e) => setLanguagesInput(e.target.value)}
            placeholder="English, Hindi"
            className={ADMIN_INPUT_CLASS}
          />
          <GradientButton variant="primary" onClick={handleSaveLanguages} className="shrink-0">
            Update Languages
          </GradientButton>
        </div>
      </GlassCard>

      <AdminModal
        open={Boolean(editing)}
        title={isNew ? 'Add Education / Certification' : 'Edit Entry'}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <AdminField label="Title">
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
            <div className="grid sm:grid-cols-2 gap-4">
              <AdminField label="Institution">
                <input
                  type="text"
                  required
                  value={editing.institution}
                  onChange={(e) => setEditing({ ...editing, institution: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Entry Type">
                <select
                  value={editing.type}
                  onChange={(e) =>
                    setEditing({ ...editing, type: e.target.value as 'degree' | 'certification' })
                  }
                  className={ADMIN_INPUT_CLASS}
                >
                  <option value="degree" className="bg-[#151C2B]">Degree</option>
                  <option value="certification" className="bg-[#151C2B]">Certification</option>
                </select>
              </AdminField>
              <AdminField label="Period">
                <input
                  type="text"
                  required
                  value={editing.period}
                  onChange={(e) => setEditing({ ...editing, period: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Location">
                <input
                  type="text"
                  value={editing.location ?? ''}
                  onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>
            <AdminField label="Description">
              <textarea
                rows={3}
                value={editing.description ?? ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
            <AdminToggle
              label="Visible on Portfolio"
              checked={editing.visible}
              onChange={(c) => setEditing({ ...editing, visible: c })}
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <GradientButton variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </GradientButton>
              <GradientButton type="submit" variant="primary">
                Save Entry
              </GradientButton>
            </div>
          </form>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Education Entry"
        message={`Delete "${deleting?.title}" from Education & Certifications?`}
        onConfirm={() => {
          if (!deleting) return;
          updatePortfolio(
            (prev) => ({
              ...prev,
              education: prev.education.filter((x) => x.id !== deleting.id),
            }),
            { module: 'Education Manager', action: `Deleted "${deleting.title}"` },
          );
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

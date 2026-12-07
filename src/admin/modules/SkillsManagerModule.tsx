import React, { useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { AVAILABLE_ICON_NAMES, IconRenderer } from '../../components/IconRenderer';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { SkillCategory, SkillItem } from '../../types/portfolio';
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

const SKILL_CATEGORIES: SkillCategory[] = [
  'CRM & Automation',
  'CMS & E-commerce',
  'Frontend Development',
  'SEO & Integrations',
  'Programming & Databases',
];

export const SkillsManagerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [editing, setEditing] = useState<SkillItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleting, setDeleting] = useState<SkillItem | null>(null);

  const sortedSkills = useMemo(
    () => [...data.skills].sort((a, b) => a.order - b.order),
    [data.skills],
  );

  const filtered = useMemo(() => {
    return sortedSkills.filter((s) => {
      const catOk = categoryFilter === 'All' || s.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const qOk = !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [sortedSkills, categoryFilter, search]);

  const openCreate = () => {
    setIsNew(true);
    setEditing({
      id: generateId('sk'),
      name: '',
      category: 'CRM & Automation',
      icon: 'Sparkles',
      visible: true,
      order: sortedSkills.length + 1,
    });
  };

  const handleSaveSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;

    const ok = updatePortfolio(
      (prev) => {
        const nextSkills = isNew
          ? [...prev.skills, { ...editing, name: editing.name.trim() }]
          : prev.skills.map((s) => (s.id === editing.id ? { ...editing, name: editing.name.trim() } : s));
        return { ...prev, skills: nextSkills };
      },
      {
        module: 'Skills Manager',
        action: `${isNew ? 'Added' : 'Updated'} skill "${editing.name.trim()}"`,
      },
    );

    if (ok) {
      addToast({ type: 'success', title: isNew ? 'Skill Added' : 'Skill Updated' });
      setEditing(null);
    }
  };

  const handleReorder = (skillId: string, direction: -1 | 1) => {
    const idx = sortedSkills.findIndex((s) => s.id === skillId);
    const reordered = moveArrayItem(sortedSkills, idx, idx + direction).map((s, i) => ({
      ...s,
      order: i + 1,
    }));
    updatePortfolio(
      (prev) => ({ ...prev, skills: reordered }),
      { module: 'Skills Manager', action: 'Reordered skills list' },
    );
  };

  const toggleVisibility = (skill: SkillItem) => {
    updatePortfolio(
      (prev) => ({
        ...prev,
        skills: prev.skills.map((s) => (s.id === skill.id ? { ...s, visible: !s.visible } : s)),
      }),
      { module: 'Skills Manager', action: `Toggled visibility for "${skill.name}"` },
    );
  };

  const confirmDelete = () => {
    if (!deleting) return;
    updatePortfolio(
      (prev) => ({ ...prev, skills: prev.skills.filter((s) => s.id !== deleting.id) }),
      { module: 'Skills Manager', action: `Deleted skill "${deleting.name}"` },
    );
    addToast({ type: 'info', title: 'Skill Deleted', description: deleting.name });
    setDeleting(null);
  };

  const columns: TableColumn<SkillItem>[] = [
    {
      key: 'name',
      header: 'Skill',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/30 flex items-center justify-center text-[var(--accent-secondary)]">
            <IconRenderer name={row.icon} className="w-4 h-4" />
          </div>
          <span className="font-medium text-[var(--text-primary)]">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <span className="px-2.5 py-1 rounded-lg text-xs bg-white/5 border border-[var(--glass-border)] text-[var(--text-secondary)]">
          {row.category}
        </span>
      ),
    },
    {
      key: 'visible',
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
        const globalIdx = sortedSkills.findIndex((s) => s.id === row.id);
        return (
          <div className="flex items-center gap-2">
            <ReorderButtons
              index={globalIdx}
              total={sortedSkills.length}
              onMoveUp={() => handleReorder(row.id, -1)}
              onMoveDown={() => handleReorder(row.id, 1)}
            />
            <button
              type="button"
              onClick={() => {
                setIsNew(false);
                setEditing({ ...row });
              }}
              aria-label={`Edit ${row.name}`}
              className="p-1.5 rounded-lg glass-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeleting(row)}
              aria-label={`Delete ${row.name}`}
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
          Manage technology skills across categories. No fabricated proficiency percentages are displayed.
        </p>
        <GradientButton variant="primary" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          <span>Add Skill</span>
        </GradientButton>
      </div>

      <AdminDataTable
        items={filtered}
        columns={columns}
        getRowKey={(r) => r.id}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search skills..."
        filterSlot={
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white/[0.04] border border-[var(--glass-border)] text-xs text-[var(--text-primary)] focus:outline-none"
          >
            <option value="All" className="bg-[#151C2B]">All Categories</option>
            {SKILL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="bg-[#151C2B]">
                {cat}
              </option>
            ))}
          </select>
        }
      />

      <AdminModal
        open={Boolean(editing)}
        title={isNew ? 'Add New Skill' : 'Edit Skill'}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSaveSkill} className="space-y-4">
            <AdminField label="Skill Name">
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="e.g., GoHighLevel"
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField label="Category">
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as SkillCategory })
                }
                className={ADMIN_INPUT_CLASS}
              >
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#151C2B]">
                    {cat}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="Icon">
              <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 max-h-40 overflow-y-auto p-2 rounded-xl bg-white/[0.03] border border-[var(--glass-border)]">
                {AVAILABLE_ICON_NAMES.map((iconName) => (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setEditing({ ...editing, icon: iconName })}
                    title={iconName}
                    className={`p-2 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      editing.icon === iconName
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-[var(--text-secondary)] hover:bg-white/10'
                    }`}
                  >
                    <IconRenderer name={iconName} className="w-4 h-4" />
                  </button>
                ))}
              </div>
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
                {isNew ? 'Add Skill' : 'Save Changes'}
              </GradientButton>
            </div>
          </form>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Skill"
        message={`Are you sure you want to remove "${deleting?.name}" from your skills list?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

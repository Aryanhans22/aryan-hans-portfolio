import React, { useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { IconRenderer } from '../../components/IconRenderer';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { SocialLinkItem } from '../../types/portfolio';
import { generateId, isValidUrl } from '../../utils/fileUtils';
import { AdminDataTable, TableColumn } from '../components/AdminDataTable';
import { ADMIN_INPUT_CLASS, AdminField, AdminToggle } from '../components/AdminFormHelpers';
import { AdminModal } from '../components/AdminModal';
import { ConfirmDialog } from '../components/ConfirmDialog';

const SOCIAL_ICONS = ['Linkedin', 'Mail', 'Github', 'Globe', 'Twitter', 'Youtube', 'Phone'];

export const SocialLinksManagerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [editing, setEditing] = useState<SocialLinkItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleting, setDeleting] = useState<SocialLinkItem | null>(null);

  const sorted = useMemo(
    () => [...data.socialLinks].sort((a, b) => a.order - b.order),
    [data.socialLinks],
  );

  const openModal = (item?: SocialLinkItem) => {
    if (item) {
      setIsNew(false);
      setEditing({ ...item });
    } else {
      setIsNew(true);
      setEditing({
        id: generateId('soc'),
        platform: '',
        label: '',
        url: '',
        icon: 'Globe',
        visible: true,
        order: sorted.length + 1,
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.platform.trim()) return;

    const ok = updatePortfolio(
      (prev) => ({
        ...prev,
        socialLinks: isNew
          ? [...prev.socialLinks, editing]
          : prev.socialLinks.map((s) => (s.id === editing.id ? editing : s)),
      }),
      {
        module: 'Social Links',
        action: `${isNew ? 'Added' : 'Updated'} social link "${editing.platform}"`,
      },
    );

    if (ok) {
      addToast({ type: 'success', title: isNew ? 'Social Link Added' : 'Social Link Updated' });
      setEditing(null);
    }
  };

  const columns: TableColumn<SocialLinkItem>[] = [
    {
      key: 'platform',
      header: 'Platform',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/5 border border-[var(--glass-border)] flex items-center justify-center text-[var(--accent-secondary)]">
            <IconRenderer name={row.icon} className="w-4 h-4" />
          </div>
          <div>
            <p className="font-medium text-[var(--text-primary)]">{row.platform}</p>
            <p className="text-xs text-[var(--text-secondary)]">{row.label}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'url',
      header: 'Profile URL',
      render: (row) => (
        <span className="text-xs text-[var(--text-secondary)] break-all">
          {row.url || 'Not configured (hidden on public site)'}
        </span>
      ),
    },
    {
      key: 'visible',
      header: 'Status',
      render: (row) => {
        const activeOnSite = row.visible && isValidUrl(row.url);
        return (
          <button
            type="button"
            onClick={() =>
              updatePortfolio(
                (prev) => ({
                  ...prev,
                  socialLinks: prev.socialLinks.map((s) =>
                    s.id === row.id ? { ...s, visible: !s.visible } : s,
                  ),
                }),
                { module: 'Social Links', action: `Toggled "${row.platform}" visibility` },
              )
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
              activeOnSite
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-white/5 text-[var(--text-secondary)] border border-[var(--glass-border)]'
            }`}
          >
            {activeOnSite ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            {activeOnSite ? 'Active' : row.visible ? 'Needs Valid URL' : 'Hidden'}
          </button>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-secondary)]">
          Manage social links. Platforms without a valid URL (like unconfigured GitHub) remain hidden on the public website.
        </p>
        <GradientButton variant="primary" onClick={() => openModal()}>
          <Plus className="w-4 h-4" />
          <span>Add Social Link</span>
        </GradientButton>
      </div>

      <AdminDataTable items={sorted} columns={columns} getRowKey={(r) => r.id} />

      <AdminModal
        open={Boolean(editing)}
        title={isNew ? 'Add Social Link' : `Edit ${editing?.platform}`}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <AdminField label="Platform Name">
                <input
                  type="text"
                  required
                  value={editing.platform}
                  onChange={(e) => setEditing({ ...editing, platform: e.target.value })}
                  placeholder="GitHub"
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Accessibility Label">
                <input
                  type="text"
                  value={editing.label}
                  onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                  placeholder="GitHub Profile"
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>
            <AdminField label="URL (https://... or mailto:...)">
              <input
                type="text"
                value={editing.url}
                onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                placeholder="https://github.com/username"
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
            <AdminField label="Icon">
              <div className="flex flex-wrap gap-2">
                {SOCIAL_ICONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setEditing({ ...editing, icon })}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs cursor-pointer ${
                      editing.icon === icon
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'glass-surface text-[var(--text-secondary)]'
                    }`}
                  >
                    <IconRenderer name={icon} className="w-3.5 h-3.5" />
                    {icon}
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
                Save Link
              </GradientButton>
            </div>
          </form>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Remove Social Link"
        message={`Remove "${deleting?.platform}" from social links?`}
        onConfirm={() => {
          if (!deleting) return;
          updatePortfolio(
            (prev) => ({
              ...prev,
              socialLinks: prev.socialLinks.filter((s) => s.id !== deleting.id),
            }),
            { module: 'Social Links', action: `Deleted "${deleting.platform}"` },
          );
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

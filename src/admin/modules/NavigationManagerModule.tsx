import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { usePortfolio } from '../../context/PortfolioContext';
import { NavigationData } from '../../types/portfolio';
import { generateId } from '../../utils/fileUtils';
import {
  ADMIN_INPUT_CLASS,
  AdminField,
  AdminToggle,
  ReorderButtons,
  SaveBar,
  moveArrayItem,
} from '../components/AdminFormHelpers';

export const NavigationManagerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [draft, setDraft] = useState<NavigationData>(() => structuredClone(data.navigation));

  useEffect(() => {
    setDraft(structuredClone(data.navigation));
  }, [data.navigation]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(data.navigation);

  const handleSave = () => {
    const normalized = {
      ...draft,
      items: draft.items.map((item, i) => ({ ...item, order: i + 1 })),
    };
    const ok = updatePortfolio(
      (prev) => ({ ...prev, navigation: normalized }),
      { module: 'Navigation Manager', action: 'Updated navbar links and action buttons' },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Navigation Updated' });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <GlassCard hoverEffect={false}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">
            Navigation Menu Items
          </h2>
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                items: [
                  ...draft.items,
                  {
                    id: generateId('nav'),
                    label: 'New Item',
                    href: '#home',
                    visible: true,
                    order: draft.items.length + 1,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-surface text-xs font-medium text-[var(--accent-secondary)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Nav Item
          </button>
        </div>

        <div className="space-y-3">
          {draft.items.map((item, idx) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-white/[0.03] border border-[var(--glass-border)] grid sm:grid-cols-12 gap-3 items-center"
            >
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => {
                    const next = [...draft.items];
                    next[idx] = { ...item, label: e.target.value };
                    setDraft({ ...draft, items: next });
                  }}
                  placeholder="Label"
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={item.href}
                  onChange={(e) => {
                    const next = [...draft.items];
                    next[idx] = { ...item, href: e.target.value };
                    setDraft({ ...draft, items: next });
                  }}
                  placeholder="#section"
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-4 flex items-center justify-end gap-2">
                <ReorderButtons
                  index={idx}
                  total={draft.items.length}
                  onMoveUp={() =>
                    setDraft({ ...draft, items: moveArrayItem(draft.items, idx, idx - 1) })
                  }
                  onMoveDown={() =>
                    setDraft({ ...draft, items: moveArrayItem(draft.items, idx, idx + 1) })
                  }
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = [...draft.items];
                    next[idx] = { ...item, visible: !item.visible };
                    setDraft({ ...draft, items: next });
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    item.visible
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-white/5 text-[var(--text-secondary)]'
                  }`}
                >
                  {item.visible ? 'Shown' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      items: draft.items.filter((x) => x.id !== item.id),
                    })
                  }
                  aria-label="Remove nav item"
                  className="p-1.5 rounded-lg glass-surface text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-4">
          Right-Side Header Buttons
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <AdminField label="Resume Button Label">
            <input
              type="text"
              value={draft.resumeButtonLabel}
              onChange={(e) => setDraft({ ...draft, resumeButtonLabel: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <div className="flex items-end">
            <div className="w-full">
              <AdminToggle
                label="Show Resume Button"
                checked={draft.showResumeButton}
                onChange={(c) => setDraft({ ...draft, showResumeButton: c })}
              />
            </div>
          </div>
          <AdminField label="CTA Button Label">
            <input
              type="text"
              value={draft.ctaLabel}
              onChange={(e) => setDraft({ ...draft, ctaLabel: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="CTA Button Link">
            <input
              type="text"
              value={draft.ctaHref}
              onChange={(e) => setDraft({ ...draft, ctaHref: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
        </div>
        <div className="mt-4">
          <AdminToggle
            label="Show Header CTA Button"
            checked={draft.showCtaButton}
            onChange={(c) => setDraft({ ...draft, showCtaButton: c })}
          />
        </div>
      </GlassCard>

      <SaveBar
        dirty={dirty}
        onSave={handleSave}
        onCancel={() => setDraft(structuredClone(data.navigation))}
      />
    </div>
  );
};

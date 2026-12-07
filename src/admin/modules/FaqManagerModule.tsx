import React, { useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { FaqItem } from '../../types/portfolio';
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

export const FaqManagerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [editing, setEditing] = useState<FaqItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleting, setDeleting] = useState<FaqItem | null>(null);
  const [marqueeInput, setMarqueeInput] = useState(() => data.marqueeItems.join(', '));

  const sorted = useMemo(
    () => [...data.faqs].sort((a, b) => a.order - b.order),
    [data.faqs],
  );

  const openModal = (item?: FaqItem) => {
    if (item) {
      setIsNew(false);
      setEditing({ ...item });
    } else {
      setIsNew(true);
      setEditing({
        id: generateId('faq'),
        question: '',
        answer: '',
        visible: true,
        order: sorted.length + 1,
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.question.trim() || !editing.answer.trim()) return;

    const ok = updatePortfolio(
      (prev) => ({
        ...prev,
        faqs: isNew
          ? [...prev.faqs, editing]
          : prev.faqs.map((f) => (f.id === editing.id ? editing : f)),
      }),
      { module: 'FAQ Manager', action: `${isNew ? 'Added' : 'Updated'} FAQ "${editing.question.slice(0, 32)}"` },
    );

    if (ok) {
      addToast({ type: 'success', title: isNew ? 'FAQ Added' : 'FAQ Updated' });
      setEditing(null);
    }
  };

  const handleSaveMarquee = () => {
    const items = marqueeInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const ok = updatePortfolio(
      (prev) => ({ ...prev, marqueeItems: items }),
      { module: 'Marquee Strip', action: 'Updated marquee ticker keywords' },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Marquee Strip Updated' });
    }
  };

  const columns: TableColumn<FaqItem>[] = [
    {
      key: 'question',
      header: 'Question',
      render: (row) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{row.question}</p>
          <p className="text-xs text-[var(--text-secondary)] line-clamp-1 mt-0.5">{row.answer}</p>
        </div>
      ),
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
                faqs: prev.faqs.map((f) => (f.id === row.id ? { ...f, visible: !f.visible } : f)),
              }),
              { module: 'FAQ Manager', action: 'Toggled FAQ visibility' },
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
                  faqs: moveArrayItem(sorted, idx, idx - 1).map((f, i) => ({ ...f, order: i + 1 })),
                }),
                { module: 'FAQ Manager', action: 'Reordered FAQs' },
              )
            }
            onMoveDown={() =>
              updatePortfolio(
                (prev) => ({
                  ...prev,
                  faqs: moveArrayItem(sorted, idx, idx + 1).map((f, i) => ({ ...f, order: i + 1 })),
                }),
                { module: 'FAQ Manager', action: 'Reordered FAQs' },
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
          Manage Frequently Asked Questions and Marquee Strip keywords.
        </p>
        <GradientButton variant="primary" onClick={() => openModal()}>
          <Plus className="w-4 h-4" />
          <span>Add FAQ</span>
        </GradientButton>
      </div>

      <AdminDataTable items={sorted} columns={columns} getRowKey={(r) => r.id} />

      <GlassCard hoverEffect={false}>
        <h3 className="font-heading text-xl text-[var(--text-primary)] mb-2">
          Marquee Strip Keywords
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mb-3">
          Comma-separated phrases scrolling inside the marquee ticker below the Number Stack.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={marqueeInput}
            onChange={(e) => setMarqueeInput(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
          <GradientButton variant="primary" onClick={handleSaveMarquee} className="shrink-0">
            Save Marquee
          </GradientButton>
        </div>
      </GlassCard>

      <AdminModal
        open={Boolean(editing)}
        title={isNew ? 'Add FAQ' : 'Edit FAQ'}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <AdminField label="Question">
              <input
                type="text"
                required
                value={editing.question}
                onChange={(e) => setEditing({ ...editing, question: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
            <AdminField label="Answer">
              <textarea
                rows={4}
                required
                value={editing.answer}
                onChange={(e) => setEditing({ ...editing, answer: e.target.value })}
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
                Save FAQ
              </GradientButton>
            </div>
          </form>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete FAQ"
        message={`Delete "${deleting?.question}"?`}
        onConfirm={() => {
          if (!deleting) return;
          updatePortfolio(
            (prev) => ({ ...prev, faqs: prev.faqs.filter((f) => f.id !== deleting.id) }),
            { module: 'FAQ Manager', action: 'Deleted FAQ entry' },
          );
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

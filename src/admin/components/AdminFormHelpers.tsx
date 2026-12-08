import React from 'react';
import { AlertCircle, ArrowDown, ArrowUp, RotateCcw, Save } from 'lucide-react';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';

export const ADMIN_INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-primary)] transition-colors';

export const AdminField: React.FC<{
  label: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, hint, children }) => (
  <div>
    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">{label}</label>
    {children}
    {hint && <p className="text-[11px] text-[var(--text-secondary)]/80 mt-1">{hint}</p>}
  </div>
);

export const AdminToggle: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-white/[0.03] border border-[var(--glass-border)] cursor-pointer select-none">
    <div>
      <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
      {description && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{description}</p>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
        checked ? 'bg-[var(--accent-secondary)]' : 'bg-white/15'
      }`}
    >
      <span
        className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </label>
);

export const SaveBar: React.FC<{
  dirty: boolean;
  onSave: () => void;
  onCancel: () => void;
  saveLabel?: string;
}> = ({ dirty, onSave, onCancel, saveLabel = 'Save Changes' }) => {
  const { storageBackend } = usePortfolio();
  const savedText =
    storageBackend === 'netlify-blobs'
      ? 'All changes synced to Netlify Blobs cloud storage'
      : storageBackend === 'local-fs'
        ? 'All changes saved to local server & IndexedDB'
        : 'All changes saved to browser IndexedDB';

  return (
  <div className="sticky bottom-4 z-20 glass-surface-strong rounded-2xl p-4 border border-[var(--glass-border)] shadow-2xl flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-2 text-xs">
      {dirty ? (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium">
          <AlertCircle className="w-3.5 h-3.5" />
          Unsaved changes
        </span>
      ) : (
        <span className="text-[var(--text-secondary)]">{savedText}</span>
      )}
    </div>

    <div className="flex items-center gap-2.5">
      <GradientButton variant="secondary" onClick={onCancel} disabled={!dirty}>
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Cancel</span>
      </GradientButton>
      <GradientButton variant="primary" onClick={onSave} disabled={!dirty}>
        <Save className="w-3.5 h-3.5" />
        <span>{saveLabel}</span>
      </GradientButton>
    </div>
  </div>
  );
};

export const ReorderButtons: React.FC<{
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
}> = ({ index, total, onMoveUp, onMoveDown }) => (
  <div className="inline-flex items-center gap-1">
    <button
      type="button"
      onClick={onMoveUp}
      disabled={index === 0}
      aria-label="Move up"
      className="p-1.5 rounded-lg glass-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
    >
      <ArrowUp className="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onClick={onMoveDown}
      disabled={index === total - 1}
      aria-label="Move down"
      className="p-1.5 rounded-lg glass-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
    >
      <ArrowDown className="w-3.5 h-3.5" />
    </button>
  </div>
);

export function moveArrayItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (toIndex < 0 || toIndex >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

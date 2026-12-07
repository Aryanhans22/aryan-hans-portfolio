import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { GradientButton } from '../../components/GradientButton';
import { AdminModal } from './AdminModal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm Delete',
  onConfirm,
  onCancel,
}) => {
  return (
    <AdminModal open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{message}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <GradientButton variant="secondary" onClick={onCancel}>
            Cancel
          </GradientButton>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </AdminModal>
  );
};

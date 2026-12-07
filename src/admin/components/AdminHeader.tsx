import React, { useRef } from 'react';
import {
  Clock,
  Download,
  ExternalLink,
  LogOut,
  Menu,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePortfolio } from '../../context/PortfolioContext';
import { downloadJson } from '../../utils/fileUtils';
import { AdminModuleId } from '../types';
import { ADMIN_SIDEBAR_ITEMS } from './AdminSidebar';

interface AdminHeaderProps {
  activeModule: AdminModuleId;
  onOpenMobileSidebar: () => void;
  onRequestReset: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  activeModule,
  onOpenMobileSidebar,
  onRequestReset,
}) => {
  const { data, importConfiguration, logoutAdmin, addToast } = usePortfolio();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentLabel =
    ADMIN_SIDEBAR_ITEMS.find((item) => item.id === activeModule)?.label || 'Dashboard';

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importConfiguration(text);
      if (!res.ok && res.error) {
        addToast({ type: 'error', title: 'Import Failed', description: res.error });
      }
    } finally {
      e.target.value = '';
    }
  };

  const formattedSaved = new Date(data.lastSavedAt).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <header className="sticky top-0 z-30 glass-surface-strong border-b border-[var(--glass-border)] px-4 sm:px-6 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open admin menu"
            className="lg:hidden p-2 rounded-xl glass-surface text-[var(--text-primary)] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <h1 className="font-heading text-lg sm:text-xl font-bold text-[var(--text-primary)] truncate">
              {currentLabel}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
              <Clock className="w-3 h-3 text-[var(--accent-secondary)]" />
              <span>Last saved: {formattedSaved}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => downloadJson(data)}
            title="Export Configuration as JSON"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-surface text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
            <span className="hidden sm:inline">Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import Configuration from JSON"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-surface text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span className="hidden sm:inline">Import JSON</span>
          </button>

          <button
            type="button"
            onClick={onRequestReset}
            title="Reset to Default Resume Data"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-surface text-xs font-medium text-amber-300/90 hover:text-amber-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset Default</span>
          </button>

          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#FACC15] to-[var(--accent-primary)] text-xs font-semibold text-[#0B0B0E] shadow-sm hover:opacity-95"
          >
            <span>View Live</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={logoutAdmin}
            title="Sign Out"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-surface text-xs font-medium text-rose-300 hover:text-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

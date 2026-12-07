import React, { useRef, useState } from 'react';
import { AlertTriangle, Download, FileText, RotateCcw, Upload } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { DEFAULT_PORTFOLIO_DATA } from '../../data/defaultPortfolio';
import { usePortfolio } from '../../context/PortfolioContext';
import { formatBytes, readFileAsDataUrl, triggerResumeDownload } from '../../utils/fileUtils';
import { ADMIN_INPUT_CLASS, AdminField } from '../components/AdminFormHelpers';

export const ResumeManagerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [buttonLabel, setButtonLabel] = useState(data.resume.downloadButtonLabel);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      addToast({ type: 'error', title: 'Invalid File', description: 'Please upload a PDF file.' });
      e.target.value = '';
      return;
    }

    if (file.size > 2.2 * 1024 * 1024) {
      addToast({
        type: 'warning',
        title: 'PDF Size Warning',
        description: 'PDFs over 2.2MB may exceed browser localStorage limits.',
      });
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const ok = updatePortfolio(
        (prev) => ({
          ...prev,
          resume: {
            ...prev.resume,
            fileName: file.name,
            fileUrl: dataUrl,
            fileSizeLabel: formatBytes(file.size),
            updatedAt: new Date().toISOString(),
          },
        }),
        { module: 'Resume Manager', action: `Uploaded resume PDF "${file.name}"` },
      );
      if (ok) {
        addToast({ type: 'success', title: 'Resume Replaced', description: file.name });
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveLabel = () => {
    const clean = buttonLabel.trim() || 'Download Resume';
    const ok = updatePortfolio(
      (prev) => ({
        ...prev,
        resume: { ...prev.resume, downloadButtonLabel: clean },
        hero: { ...prev.hero, resumeButtonLabel: clean },
        about: { ...prev.about, resumeButtonLabel: clean },
        navigation: { ...prev.navigation, resumeButtonLabel: clean },
      }),
      { module: 'Resume Manager', action: `Updated resume button label to "${clean}"` },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Button Label Updated' });
    }
  };

  return (
    <div className="space-y-6">
      <GlassCard hoverEffect={false}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/35 flex items-center justify-center text-[var(--accent-secondary)] shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                {data.resume.fileName}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {data.resume.fileSizeLabel} · Updated{' '}
                {new Date(data.resume.updatedAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleUploadPdf}
              className="hidden"
            />
            <GradientButton
              variant="secondary"
              onClick={() => triggerResumeDownload(data.resume.fileUrl, data.resume.fileName)}
            >
              <Download className="w-4 h-4" />
              <span>Test Download</span>
            </GradientButton>
            <GradientButton variant="primary" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-4 h-4" />
              <span>Upload New PDF</span>
            </GradientButton>
            <button
              type="button"
              onClick={() =>
                updatePortfolio(
                  (prev) => ({
                    ...prev,
                    resume: structuredClone(DEFAULT_PORTFOLIO_DATA.resume),
                  }),
                  { module: 'Resume Manager', action: 'Restored default resume PDF' },
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-surface text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Use Default PDF</span>
            </button>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 flex items-start gap-2.5 text-xs text-amber-200/90">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Frontend storage note: Uploaded PDFs are persisted in browser localStorage (~5MB total limit). Keep resume PDFs under 2MB for smooth browser persistence.
          </span>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full">
            <AdminField label="Global Resume Download Button Text">
              <input
                type="text"
                value={buttonLabel}
                onChange={(e) => setButtonLabel(e.target.value)}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          </div>
          <GradientButton variant="primary" onClick={handleSaveLabel} className="shrink-0">
            Update Button Text
          </GradientButton>
        </div>
      </GlassCard>

      <GlassCard hoverEffect={false} padding="p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
          Resume PDF Preview
        </p>
        <div className="rounded-xl overflow-hidden border border-[var(--glass-border)] bg-[#0C101B] h-[480px]">
          <iframe
            title="Resume PDF Preview"
            src={data.resume.fileUrl}
            className="w-full h-full"
          />
        </div>
      </GlassCard>
    </div>
  );
};

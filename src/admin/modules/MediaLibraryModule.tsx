import React, { useMemo, useRef, useState } from 'react';
import {
  Cloud,
  Database,
  Eye,
  Link2,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { estimatePortfolioStorage } from '../../services/storageService';
import { MediaAsset, MediaCategory } from '../../types/portfolio';
import { formatBytes, generateId } from '../../utils/fileUtils';
import { ADMIN_INPUT_CLASS, AdminField } from '../components/AdminFormHelpers';
import { AdminModal } from '../components/AdminModal';
import { ConfirmDialog } from '../components/ConfirmDialog';

const CATEGORIES: Array<'all' | MediaCategory> = ['all', 'profile', 'project', 'seo', 'general'];

export const MediaLibraryModule: React.FC = () => {
  const {
    data,
    storageBackend,
    updatePortfolio,
    uploadMediaFile,
    deleteMediaAsset,
    syncToCloud,
    addToast,
  } = usePortfolio();

  const [filter, setFilter] = useState<'all' | MediaCategory>('all');
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [deleting, setDeleting] = useState<MediaAsset | null>(null);
  const [addUrlOpen, setAddUrlOpen] = useState(false);
  const [newUrlName, setNewUrlName] = useState('');
  const [newUrlValue, setNewUrlValue] = useState('');
  const [newUrlCategory, setNewUrlCategory] = useState<MediaCategory>('project');
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('project');
  const [uploading, setUploading] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const filteredAssets = useMemo(() => {
    if (filter === 'all') return data.media;
    return data.media.filter((m) => m.category === filter);
  }, [data.media, filter]);

  const diagnostics = useMemo(() => estimatePortfolioStorage(data), [data]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    let uploadedCount = 0;
    try {
      for (const file of files) {
        const asset = await uploadMediaFile(file, uploadCategory);
        if (asset) uploadedCount += 1;
      }
      if (uploadedCount > 0) {
        addToast({
          type: 'success',
          title: uploadedCount === 1 ? 'Image Uploaded' : `${uploadedCount} Images Uploaded`,
          description: files.map((f) => f.name).join(', '),
        });
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replacingId) return;
    setUploading(true);
    try {
      const existing = data.media.find((m) => m.id === replacingId);
      const updated = await uploadMediaFile(
        file,
        existing?.category || uploadCategory,
        replacingId,
      );
      if (updated) {
        addToast({ type: 'success', title: 'Asset Replaced', description: file.name });
      }
    } finally {
      setUploading(false);
      setReplacingId(null);
      e.target.value = '';
    }
  };

  const handleAddByUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrlName.trim() || !newUrlValue.trim()) return;
    const asset: MediaAsset = {
      id: generateId('media'),
      name: newUrlName.trim(),
      url: newUrlValue.trim(),
      category: newUrlCategory,
      alt: newUrlName.trim(),
      createdAt: new Date().toISOString(),
    };
    const ok = updatePortfolio(
      (prev) => ({ ...prev, media: [asset, ...prev.media] }),
      { module: 'Media Library', action: `Added image URL "${asset.name}"` },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Image Added' });
      setAddUrlOpen(false);
      setNewUrlName('');
      setNewUrlValue('');
    }
  };

  const backendLabel =
    storageBackend === 'netlify-blobs'
      ? 'Netlify Blobs (Cloud Storage)'
      : storageBackend === 'local-fs'
        ? 'Local Server Disk + IndexedDB'
        : 'Browser IndexedDB (High-Capacity Offline)';

  return (
    <div className="space-y-6">
      {/* Storage Architecture & Capacity Summary */}
      <GlassCard hoverEffect={false} padding="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/30 flex items-center justify-center text-[var(--accent-primary)]">
              {storageBackend === 'indexeddb' ? (
                <Database className="w-5 h-5" />
              ) : (
                <Cloud className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{backendLabel}</p>
              <p className="text-xs text-[var(--text-secondary)]">
                {diagnostics.mediaCount} assets · {diagnostics.projectCount} projects · Config size:{' '}
                <span className="text-[var(--text-primary)] font-medium">
                  {formatBytes(diagnostics.jsonBytes)}
                </span>
                {diagnostics.cloudMediaCount > 0 && ` · ${diagnostics.cloudMediaCount} stored in Cloud Blobs`}
              </p>
            </div>
          </div>

          {diagnostics.inlineDataUrlCount > 0 && storageBackend !== 'indexeddb' && (
            <button
              type="button"
              onClick={() => void syncToCloud()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs font-medium text-amber-300 hover:bg-amber-500/25 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Move {diagnostics.inlineDataUrlCount} inline upload(s) to Cloud Blobs</span>
            </button>
          )}
        </div>
      </GlassCard>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize cursor-pointer ${
                filter === cat
                  ? 'bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] text-white'
                  : 'glass-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as MediaCategory)}
            aria-label="Upload target category"
            className="px-3 py-2 rounded-xl bg-white/[0.04] border border-[var(--glass-border)] text-xs text-[var(--text-primary)]"
          >
            <option value="profile" className="bg-[#151C2B]">Category: Profile</option>
            <option value="project" className="bg-[#151C2B]">Category: Project</option>
            <option value="seo" className="bg-[#151C2B]">Category: SEO</option>
            <option value="general" className="bg-[#151C2B]">Category: General</option>
          </select>

          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleUploadFiles}
            className="hidden"
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*"
            onChange={handleReplaceFile}
            className="hidden"
          />

          <GradientButton variant="secondary" onClick={() => setAddUrlOpen(true)}>
            <Link2 className="w-4 h-4" />
            <span>Add URL</span>
          </GradientButton>

          <GradientButton
            variant="primary"
            disabled={uploading}
            onClick={() => uploadInputRef.current?.click()}
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
          </GradientButton>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredAssets.map((asset) => (
          <GlassCard key={asset.id} padding="p-0" className="overflow-hidden flex flex-col">
            <div className="relative aspect-[16/10] bg-[#0B101C] border-b border-[var(--glass-border)]">
              <img src={asset.url} alt={asset.alt} className="w-full h-full object-cover object-top" />
              <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[#101522]/85 text-white border border-white/15">
                {asset.category}
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{asset.name}</p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">{asset.id}</p>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-[var(--glass-border)]">
                <button
                  type="button"
                  onClick={() => setPreviewAsset(asset)}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg glass-surface text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    setReplacingId(asset.id);
                    replaceInputRef.current?.click();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg glass-surface text-xs text-[var(--accent-secondary)] hover:bg-white/10 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(asset)}
                  aria-label={`Delete ${asset.name}`}
                  className="p-1.5 rounded-lg glass-surface text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      <AdminModal
        open={Boolean(previewAsset)}
        title={previewAsset?.name || 'Preview Asset'}
        onClose={() => setPreviewAsset(null)}
        maxWidth="max-w-3xl"
      >
        {previewAsset && (
          <div className="space-y-3">
            <img
              src={previewAsset.url}
              alt={previewAsset.alt}
              className="w-full rounded-2xl border border-[var(--glass-border)] max-h-[65vh] object-contain bg-[#0B101C]"
            />
            <p className="text-xs text-[var(--text-secondary)]">
              Asset ID: <code className="text-[var(--text-primary)]">{previewAsset.id}</code>
            </p>
          </div>
        )}
      </AdminModal>

      <AdminModal open={addUrlOpen} title="Add External Image URL" onClose={() => setAddUrlOpen(false)}>
        <form onSubmit={handleAddByUrl} className="space-y-4">
          <AdminField label="Asset Name">
            <input
              type="text"
              required
              value={newUrlName}
              onChange={(e) => setNewUrlName(e.target.value)}
              placeholder="Client Screenshot"
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Image URL">
            <input
              type="url"
              required
              value={newUrlValue}
              onChange={(e) => setNewUrlValue(e.target.value)}
              placeholder="https://..."
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Category">
            <select
              value={newUrlCategory}
              onChange={(e) => setNewUrlCategory(e.target.value as MediaCategory)}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="profile" className="bg-[#151C2B]">Profile</option>
              <option value="project" className="bg-[#151C2B]">Project</option>
              <option value="seo" className="bg-[#151C2B]">SEO</option>
              <option value="general" className="bg-[#151C2B]">General</option>
            </select>
          </AdminField>
          <div className="flex justify-end gap-2.5 pt-2">
            <GradientButton variant="secondary" onClick={() => setAddUrlOpen(false)}>
              Cancel
            </GradientButton>
            <GradientButton type="submit" variant="primary">
              Add Image
            </GradientButton>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete Media Asset"
        message={`Delete "${deleting?.name}" from Media Library? Any section referencing it will fall back to a default placeholder.`}
        onConfirm={() => {
          if (!deleting) return;
          void deleteMediaAsset(deleting);
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

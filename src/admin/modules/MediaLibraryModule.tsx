import React, { useMemo, useRef, useState } from 'react';
import { Eye, Link2, RefreshCw, Trash2, Upload } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { GradientButton } from '../../components/GradientButton';
import { usePortfolio } from '../../context/PortfolioContext';
import { MediaAsset, MediaCategory } from '../../types/portfolio';
import { generateId, optimizeImageUpload } from '../../utils/fileUtils';
import { ADMIN_INPUT_CLASS, AdminField } from '../components/AdminFormHelpers';
import { AdminModal } from '../components/AdminModal';
import { ConfirmDialog } from '../components/ConfirmDialog';

const CATEGORIES: Array<'all' | MediaCategory> = ['all', 'profile', 'project', 'seo', 'general'];

export const MediaLibraryModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [filter, setFilter] = useState<'all' | MediaCategory>('all');
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [deleting, setDeleting] = useState<MediaAsset | null>(null);
  const [addUrlOpen, setAddUrlOpen] = useState(false);
  const [newUrlName, setNewUrlName] = useState('');
  const [newUrlValue, setNewUrlValue] = useState('');
  const [newUrlCategory, setNewUrlCategory] = useState<MediaCategory>('project');
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('project');

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const filteredAssets = useMemo(() => {
    if (filter === 'all') return data.media;
    return data.media.filter((m) => m.category === filter);
  }, [data.media, filter]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await optimizeImageUpload(file);
      const asset: MediaAsset = {
        id: generateId('media'),
        name: file.name,
        url: dataUrl,
        category: uploadCategory,
        alt: file.name,
        createdAt: new Date().toISOString(),
      };
      const ok = updatePortfolio(
        (prev) => ({ ...prev, media: [asset, ...prev.media] }),
        { module: 'Media Library', action: `Uploaded "${file.name}"` },
      );
      if (ok) {
        addToast({ type: 'success', title: 'Image Uploaded', description: file.name });
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replacingId) return;
    try {
      const dataUrl = await optimizeImageUpload(file);
      const ok = updatePortfolio(
        (prev) => ({
          ...prev,
          media: prev.media.map((m) =>
            m.id === replacingId ? { ...m, url: dataUrl, name: file.name } : m,
          ),
        }),
        { module: 'Media Library', action: `Replaced asset "${file.name}"` },
      );
      if (ok) {
        addToast({ type: 'success', title: 'Asset Replaced', description: file.name });
      }
    } finally {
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

  return (
    <div className="space-y-6">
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

          <GradientButton variant="primary" onClick={() => uploadInputRef.current?.click()}>
            <Upload className="w-4 h-4" />
            <span>Upload Image</span>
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
                  onClick={() => {
                    setReplacingId(asset.id);
                    replaceInputRef.current?.click();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg glass-surface text-xs text-[var(--accent-secondary)] hover:bg-white/10 cursor-pointer"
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
          updatePortfolio(
            (prev) => ({
              ...prev,
              media: prev.media.filter((m) => m.id !== deleting.id),
            }),
            { module: 'Media Library', action: `Deleted "${deleting.name}"` },
          );
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

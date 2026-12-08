import React, { useRef, useState } from 'react';
import { Check, Loader2, Upload } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { MediaCategory } from '../../types/portfolio';
import { AdminModal } from './AdminModal';

interface MediaPickerModalProps {
  open: boolean;
  selectedId: string;
  onSelect: (mediaId: string) => void;
  onClose: () => void;
  defaultCategory?: MediaCategory;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  open,
  selectedId,
  onSelect,
  onClose,
  defaultCategory = 'general',
}) => {
  const { data, uploadMediaFile, addToast } = usePortfolio();
  const uploadRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const asset = await uploadMediaFile(file, defaultCategory);
      if (asset) {
        addToast({ type: 'success', title: 'Screenshot Uploaded', description: asset.name });
        onSelect(asset.id);
        onClose();
      }
    } catch {
      addToast({ type: 'error', title: 'Upload Failed', description: 'Could not process image file.' });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <AdminModal
      open={open}
      title="Select Image from Media Library"
      subtitle="Pick an existing asset or upload a new screenshot to Cloud / IndexedDB storage."
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <input
            ref={uploadRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => uploadRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>{uploading ? 'Uploading...' : 'Upload New Image'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {data.media.map((asset) => {
            const isSelected = asset.id === selectedId;
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => {
                  onSelect(asset.id);
                  onClose();
                }}
                className={`group relative rounded-2xl overflow-hidden border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--accent-secondary)] ring-2 ring-[var(--accent-secondary)]/40'
                    : 'border-[var(--glass-border)] hover:border-[var(--accent-primary)]/50'
                }`}
              >
                <div className="aspect-[16/10] bg-[#0B101C]">
                  <img src={asset.url} alt={asset.alt} className="w-full h-full object-cover object-top" />
                </div>
                <div className="p-2.5 bg-white/[0.03]">
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{asset.name}</p>
                  <p className="text-[10px] text-[var(--text-secondary)] uppercase">{asset.category}</p>
                </div>
                {isSelected && (
                  <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[var(--accent-secondary)] text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </AdminModal>
  );
};

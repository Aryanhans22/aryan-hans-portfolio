import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { usePortfolio } from '../../context/PortfolioContext';
import { SeoData } from '../../types/portfolio';
import { ADMIN_INPUT_CLASS, AdminField, SaveBar } from '../components/AdminFormHelpers';
import { MediaPickerModal } from '../components/MediaPickerModal';

export const SeoManagerModule: React.FC = () => {
  const { data, updatePortfolio, resolveMediaUrl, addToast } = usePortfolio();
  const [draft, setDraft] = useState<SeoData>(() => structuredClone(data.seo));
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setDraft(structuredClone(data.seo));
  }, [data.seo]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(data.seo);

  const handleSave = () => {
    const ok = updatePortfolio(
      (prev) => ({ ...prev, seo: draft }),
      { module: 'SEO Manager', action: 'Updated page title, meta description, and Open Graph tags' },
    );
    if (ok) {
      addToast({ type: 'success', title: 'SEO Settings Saved', description: 'Document head updated live.' });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-5">
          Search Engine Optimization
        </h2>
        <div className="space-y-4">
          <AdminField label="Page Title">
            <input
              type="text"
              value={draft.pageTitle}
              onChange={(e) => setDraft({ ...draft, pageTitle: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Meta Description">
            <textarea
              rows={3}
              value={draft.metaDescription}
              onChange={(e) => setDraft({ ...draft, metaDescription: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Keywords (comma-separated)">
            <input
              type="text"
              value={draft.keywords}
              onChange={(e) => setDraft({ ...draft, keywords: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Favicon URL">
            <input
              type="text"
              value={draft.faviconUrl}
              onChange={(e) => setDraft({ ...draft, faviconUrl: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
        </div>
      </GlassCard>

      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-5">
          Open Graph / Social Sharing
        </h2>
        <div className="grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-4">
            <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[var(--glass-border)] bg-[#0C101B]">
              <img
                src={resolveMediaUrl(draft.ogImageId)}
                alt="OG sharing preview"
                className="w-full h-full object-cover"
              />
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl glass-surface text-xs font-medium text-[var(--text-primary)] hover:bg-white/10 cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 text-[var(--accent-secondary)]" />
              <span>Set Social Sharing Image</span>
            </button>
          </div>
          <div className="md:col-span-8 space-y-4">
            <AdminField label="Open Graph Title">
              <input
                type="text"
                value={draft.ogTitle}
                onChange={(e) => setDraft({ ...draft, ogTitle: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
            <AdminField label="Open Graph Description">
              <textarea
                rows={3}
                value={draft.ogDescription}
                onChange={(e) => setDraft({ ...draft, ogDescription: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          </div>
        </div>
      </GlassCard>

      <SaveBar
        dirty={dirty}
        onSave={handleSave}
        onCancel={() => setDraft(structuredClone(data.seo))}
      />

      <MediaPickerModal
        open={pickerOpen}
        selectedId={draft.ogImageId}
        onSelect={(id) => setDraft({ ...draft, ogImageId: id })}
        onClose={() => setPickerOpen(false)}
        defaultCategory="seo"
      />
    </div>
  );
};

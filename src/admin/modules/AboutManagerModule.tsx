import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { usePortfolio } from '../../context/PortfolioContext';
import { AboutData } from '../../types/portfolio';
import { ADMIN_INPUT_CLASS, AdminField, AdminToggle, SaveBar } from '../components/AdminFormHelpers';
import { MediaPickerModal } from '../components/MediaPickerModal';

export const AboutManagerModule: React.FC = () => {
  const { data, updatePortfolio, resolveMediaUrl, addToast } = usePortfolio();
  const [draft, setDraft] = useState<AboutData>(() => structuredClone(data.about));
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setDraft(structuredClone(data.about));
  }, [data.about]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(data.about);

  const handleSave = () => {
    const ok = updatePortfolio(
      (prev) => ({ ...prev, about: draft }),
      { module: 'About Manager', action: 'Updated biography, location, and designation' },
    );
    if (ok) {
      addToast({ type: 'success', title: 'About Section Saved', description: 'Biography updated.' });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <GlassCard hoverEffect={false}>
        <div className="grid md:grid-cols-12 gap-6">
          <div className="md:col-span-4 space-y-3">
            <div className="rounded-2xl overflow-hidden border border-[var(--glass-border)] aspect-[4/4.2] bg-[#0C101B]">
              <img
                src={resolveMediaUrl(draft.profileImageId)}
                alt="About profile"
                className="w-full h-full object-cover"
              />
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl glass-surface text-xs font-medium text-[var(--text-primary)] hover:bg-white/10 cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 text-[var(--accent-secondary)]" />
              <span>Select Profile Image</span>
            </button>
            <AdminToggle
              label="Show About Section"
              checked={draft.visible}
              onChange={(c) => setDraft({ ...draft, visible: c })}
            />
          </div>

          <div className="md:col-span-8 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <AdminField label="Section Heading">
                <input
                  type="text"
                  value={draft.heading}
                  onChange={(e) => setDraft({ ...draft, heading: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Location">
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Current Designation">
                <input
                  type="text"
                  value={draft.currentPosition}
                  onChange={(e) => setDraft({ ...draft, currentPosition: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Current Company">
                <input
                  type="text"
                  value={draft.currentCompany}
                  onChange={(e) => setDraft({ ...draft, currentCompany: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>

            <AdminField label="Experience Summary Pill">
              <input
                type="text"
                value={draft.experienceSummary}
                onChange={(e) => setDraft({ ...draft, experienceSummary: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Biography Paragraphs
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({ ...draft, paragraphs: [...draft.paragraphs, 'New paragraph...'] })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-secondary)] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Paragraph
                </button>
              </div>
              {draft.paragraphs.map((p, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <textarea
                    rows={2}
                    value={p}
                    onChange={(e) => {
                      const next = [...draft.paragraphs];
                      next[idx] = e.target.value;
                      setDraft({ ...draft, paragraphs: next });
                    }}
                    className={ADMIN_INPUT_CLASS}
                  />
                  {draft.paragraphs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          paragraphs: draft.paragraphs.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label="Remove paragraph"
                      className="p-2.5 rounded-xl glass-surface text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>

      <SaveBar
        dirty={dirty}
        onSave={handleSave}
        onCancel={() => setDraft(structuredClone(data.about))}
      />

      <MediaPickerModal
        open={pickerOpen}
        selectedId={draft.profileImageId}
        onSelect={(id) => setDraft({ ...draft, profileImageId: id })}
        onClose={() => setPickerOpen(false)}
        defaultCategory="profile"
      />
    </div>
  );
};

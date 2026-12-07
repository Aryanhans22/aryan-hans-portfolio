import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { usePortfolio } from '../../context/PortfolioContext';
import { HeroData } from '../../types/portfolio';
import { ADMIN_INPUT_CLASS, AdminField, AdminToggle, SaveBar } from '../components/AdminFormHelpers';
import { MediaPickerModal } from '../components/MediaPickerModal';

export const HeroManagerModule: React.FC = () => {
  const { data, updatePortfolio, resolveMediaUrl, addToast } = usePortfolio();
  const [draft, setDraft] = useState<HeroData>(() => structuredClone(data.hero));
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setDraft(structuredClone(data.hero));
  }, [data.hero]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(data.hero);

  const handleSave = () => {
    const ok = updatePortfolio(
      (prev) => ({ ...prev, hero: draft }),
      { module: 'Hero Manager', action: 'Updated hero headline, CTAs, and identity panel' },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Hero Updated', description: 'Hero section changes saved.' });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-5">
          Hero Copy &amp; Badge
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <AdminField label="Availability Badge">
            <input
              type="text"
              value={draft.badge}
              onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Identity Panel Status Text">
            <input
              type="text"
              value={draft.statusText}
              onChange={(e) => setDraft({ ...draft, statusText: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Heading Line 1">
            <input
              type="text"
              value={draft.headingLine1}
              onChange={(e) => setDraft({ ...draft, headingLine1: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Gradient Highlight 1">
            <input
              type="text"
              value={draft.headingHighlight1}
              onChange={(e) => setDraft({ ...draft, headingHighlight1: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Heading Line 2 (Optional prefix)">
            <input
              type="text"
              value={draft.headingLine2}
              onChange={(e) => setDraft({ ...draft, headingLine2: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Gradient Highlight 2">
            <input
              type="text"
              value={draft.headingHighlight2}
              onChange={(e) => setDraft({ ...draft, headingHighlight2: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
        </div>

        <div className="mt-4">
          <AdminField label="Hero Description">
            <textarea
              rows={3}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
        </div>
      </GlassCard>

      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-5">
          Hero Image &amp; Call-to-Actions
        </h2>
        <div className="grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-4">
            <div className="rounded-2xl overflow-hidden border border-[var(--glass-border)] aspect-[5/4] bg-[#0C101B]">
              <img
                src={resolveMediaUrl(draft.profileImageId)}
                alt="Hero profile"
                className="w-full h-full object-cover"
              />
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl glass-surface text-xs font-medium text-[var(--text-primary)] hover:bg-white/10 cursor-pointer"
            >
              <ImageIcon className="w-4 h-4 text-[var(--accent-secondary)]" />
              <span>Change Hero Image</span>
            </button>
          </div>

          <div className="md:col-span-8 space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <AdminField label="Primary CTA Label">
                <input
                  type="text"
                  value={draft.primaryCta.label}
                  onChange={(e) =>
                    setDraft({ ...draft, primaryCta: { ...draft.primaryCta, label: e.target.value } })
                  }
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Primary CTA URL / Anchor">
                <input
                  type="text"
                  value={draft.primaryCta.href}
                  onChange={(e) =>
                    setDraft({ ...draft, primaryCta: { ...draft.primaryCta, href: e.target.value } })
                  }
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Secondary CTA Label">
                <input
                  type="text"
                  value={draft.secondaryCta.label}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      secondaryCta: { ...draft.secondaryCta, label: e.target.value },
                    })
                  }
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Secondary CTA URL / Anchor">
                <input
                  type="text"
                  value={draft.secondaryCta.href}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      secondaryCta: { ...draft.secondaryCta, href: e.target.value },
                    })
                  }
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Resume Button Label">
                <input
                  type="text"
                  value={draft.resumeButtonLabel}
                  onChange={(e) => setDraft({ ...draft, resumeButtonLabel: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-4">
          Show / Hide Hero Elements &amp; Floating Cards
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
          <AdminToggle
            label="Availability Badge"
            checked={draft.showBadge}
            onChange={(c) => setDraft({ ...draft, showBadge: c })}
          />
          <AdminToggle
            label="Social Icons"
            checked={draft.showSocialIcons}
            onChange={(c) => setDraft({ ...draft, showSocialIcons: c })}
          />
          <AdminToggle
            label="Identity Panel"
            checked={draft.showIdentityPanel}
            onChange={(c) => setDraft({ ...draft, showIdentityPanel: c })}
          />
          <AdminToggle
            label="Orbital Elements"
            checked={draft.showOrbitalElements}
            onChange={(c) => setDraft({ ...draft, showOrbitalElements: c })}
          />
          <AdminToggle
            label="Status Indicator"
            checked={draft.showStatusIndicator}
            onChange={(c) => setDraft({ ...draft, showStatusIndicator: c })}
          />
          <AdminToggle
            label="Resume Download Button"
            checked={draft.showResumeButton}
            onChange={(c) => setDraft({ ...draft, showResumeButton: c })}
          />
        </div>

        <div className="space-y-3">
          {draft.floatingCards.map((fc, idx) => (
            <div
              key={fc.id}
              className="p-3.5 rounded-xl bg-white/[0.03] border border-[var(--glass-border)] grid sm:grid-cols-12 gap-3 items-center"
            >
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={fc.label}
                  onChange={(e) => {
                    const next = [...draft.floatingCards];
                    next[idx] = { ...fc, label: e.target.value };
                    setDraft({ ...draft, floatingCards: next });
                  }}
                  placeholder="Card Title"
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-5">
                <input
                  type="text"
                  value={fc.sublabel}
                  onChange={(e) => {
                    const next = [...draft.floatingCards];
                    next[idx] = { ...fc, sublabel: e.target.value };
                    setDraft({ ...draft, floatingCards: next });
                  }}
                  placeholder="Card Sublabel"
                  className={ADMIN_INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <AdminToggle
                  label="Visible"
                  checked={fc.visible}
                  onChange={(c) => {
                    const next = [...draft.floatingCards];
                    next[idx] = { ...fc, visible: c };
                    setDraft({ ...draft, floatingCards: next });
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <SaveBar
        dirty={dirty}
        onSave={handleSave}
        onCancel={() => setDraft(structuredClone(data.hero))}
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

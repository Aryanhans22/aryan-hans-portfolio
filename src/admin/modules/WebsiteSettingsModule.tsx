import React, { useEffect, useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { usePortfolio } from '../../context/PortfolioContext';
import { SectionVisibility, WebsiteSettings } from '../../types/portfolio';
import { ADMIN_INPUT_CLASS, AdminField, AdminToggle, SaveBar } from '../components/AdminFormHelpers';

const SECTION_LABELS: Array<{ key: keyof SectionVisibility; label: string }> = [
  { key: 'hero', label: 'Hero Section' },
  { key: 'stats', label: 'Number Stack & Marquee Strip' },
  { key: 'about', label: 'About Me Section' },
  { key: 'skills', label: 'Skills & Technologies' },
  { key: 'experience', label: 'Work Experience Timeline' },
  { key: 'projects', label: 'Featured Projects' },
  { key: 'education', label: 'Education & Certifications' },
  { key: 'leadership', label: 'Leadership & Languages' },
  { key: 'faq', label: 'FAQ Section' },
  { key: 'contact', label: 'Contact Section' },
  { key: 'finalCta', label: 'Final CTA Banner' },
];

export const WebsiteSettingsModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [draft, setDraft] = useState<WebsiteSettings>(() => structuredClone(data.settings));

  useEffect(() => {
    setDraft(structuredClone(data.settings));
  }, [data.settings]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(data.settings);

  const handleSave = () => {
    const ok = updatePortfolio(
      (prev) => ({ ...prev, settings: draft }),
      { module: 'Website Settings', action: 'Updated global site identity and section visibility' },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Settings Saved', description: 'Website settings updated.' });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-5">
          Brand &amp; General Identity
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <AdminField label="Website Name">
            <input
              type="text"
              value={draft.siteName}
              onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Logo Text">
            <input
              type="text"
              value={draft.logoText}
              onChange={(e) => setDraft({ ...draft, logoText: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Professional Title">
            <input
              type="text"
              value={draft.professionalTitle}
              onChange={(e) => setDraft({ ...draft, professionalTitle: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Footer Subtitle">
            <input
              type="text"
              value={draft.footerSubtext}
              onChange={(e) => setDraft({ ...draft, footerSubtext: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <AdminField label="Copyright Text">
            <input
              type="text"
              value={draft.copyrightText}
              onChange={(e) => setDraft({ ...draft, copyrightText: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
          <div className="flex items-end">
            <div className="w-full">
              <AdminToggle
                label="Website Loading Screen"
                description="Show subtle entrance loader on initial page load"
                checked={draft.loadingAnimationEnabled}
                onChange={(checked) => setDraft({ ...draft, loadingAnimationEnabled: checked })}
              />
            </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-4">
          Section Visibility Controls
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {SECTION_LABELS.map(({ key, label }) => (
            <AdminToggle
              key={key}
              label={label}
              checked={draft.sectionVisibility[key]}
              onChange={(checked) =>
                setDraft({
                  ...draft,
                  sectionVisibility: { ...draft.sectionVisibility, [key]: checked },
                })
              }
            />
          ))}
        </div>
      </GlassCard>

      <SaveBar
        dirty={dirty}
        onSave={handleSave}
        onCancel={() => setDraft(structuredClone(data.settings))}
      />
    </div>
  );
};

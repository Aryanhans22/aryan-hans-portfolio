import React, { useEffect, useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { DEFAULT_PORTFOLIO_DATA } from '../../data/defaultPortfolio';
import { usePortfolio } from '../../context/PortfolioContext';
import { AnimationIntensity, ThemeData } from '../../types/portfolio';
import { ADMIN_INPUT_CLASS, AdminField, SaveBar } from '../components/AdminFormHelpers';

export const ThemeCustomizerModule: React.FC = () => {
  const { data, updatePortfolio, addToast } = usePortfolio();
  const [draft, setDraft] = useState<ThemeData>(() => structuredClone(data.theme));

  useEffect(() => {
    setDraft(structuredClone(data.theme));
  }, [data.theme]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(data.theme);

  const handleSave = () => {
    const ok = updatePortfolio(
      (prev) => ({ ...prev, theme: draft }),
      { module: 'Theme Customizer', action: `Updated theme (${draft.mode} mode, ${draft.primaryAccent})` },
    );
    if (ok) {
      addToast({ type: 'success', title: 'Theme Updated', description: 'CSS variables updated live.' });
    }
  };

  const applyThemePreset = (mode: 'dark' | 'light') => {
    if (mode === 'light') {
      setDraft({
        ...draft,
        mode: 'light',
        primaryBg: '#f6f1e7',
        secondaryBg: '#efe6d4',
        textColor: '#0d0b09',
        secondaryTextColor: '#6b6358',
      });
    } else {
      setDraft({
        ...draft,
        mode: 'dark',
        primaryBg: '#070605',
        secondaryBg: '#15110c',
        textColor: '#f6f1e7',
        secondaryTextColor: '#a39b8f',
      });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <GlassCard hoverEffect={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              Theme Mode &amp; Palette
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Adjust colors, frosted glass opacity, blur intensity, and corner radii.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDraft(structuredClone(DEFAULT_PORTFOLIO_DATA.theme))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-surface text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Theme Preset
          </button>
        </div>

        {/* Light / Dark switcher */}
        <div className="grid grid-cols-2 gap-3 max-w-sm mb-6">
          <button
            type="button"
            onClick={() => applyThemePreset('dark')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium border cursor-pointer transition-all ${
              draft.mode === 'dark'
                ? 'bg-[var(--accent-primary)]/20 border-[var(--accent-primary)] text-[var(--text-primary)]'
                : 'glass-surface text-[var(--text-secondary)]'
            }`}
          >
            <Moon className="w-4 h-4" />
            Dark Glass
          </button>
          <button
            type="button"
            onClick={() => applyThemePreset('light')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium border cursor-pointer transition-all ${
              draft.mode === 'light'
                ? 'bg-[var(--accent-secondary)]/20 border-[var(--accent-secondary)] text-[var(--text-primary)]'
                : 'glass-surface text-[var(--text-secondary)]'
            }`}
          >
            <Sun className="w-4 h-4" />
            Light Glass
          </button>
        </div>

        {/* Color Pickers */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <AdminField label="Primary Accent">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={draft.primaryAccent}
                onChange={(e) => setDraft({ ...draft, primaryAccent: e.target.value })}
                className="w-10 h-10 rounded-lg border border-[var(--glass-border)] bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={draft.primaryAccent}
                onChange={(e) => setDraft({ ...draft, primaryAccent: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </div>
          </AdminField>

          <AdminField label="Secondary Accent">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={draft.secondaryAccent}
                onChange={(e) => setDraft({ ...draft, secondaryAccent: e.target.value })}
                className="w-10 h-10 rounded-lg border border-[var(--glass-border)] bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={draft.secondaryAccent}
                onChange={(e) => setDraft({ ...draft, secondaryAccent: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </div>
          </AdminField>

          <AdminField label="Background Color">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={draft.primaryBg}
                onChange={(e) => setDraft({ ...draft, primaryBg: e.target.value })}
                className="w-10 h-10 rounded-lg border border-[var(--glass-border)] bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={draft.primaryBg}
                onChange={(e) => setDraft({ ...draft, primaryBg: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </div>
          </AdminField>

          <AdminField label="Text Color">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={draft.textColor}
                onChange={(e) => setDraft({ ...draft, textColor: e.target.value })}
                className="w-10 h-10 rounded-lg border border-[var(--glass-border)] bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={draft.textColor}
                onChange={(e) => setDraft({ ...draft, textColor: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </div>
          </AdminField>
        </div>
      </GlassCard>

      <GlassCard hoverEffect={false}>
        <h2 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-5">
          Glassmorphism &amp; Motion Tuning
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <AdminField label={`Glass Opacity (${draft.glassOpacity.toFixed(3)})`}>
            <input
              type="range"
              min="0.02"
              max="0.16"
              step="0.005"
              value={draft.glassOpacity}
              onChange={(e) => setDraft({ ...draft, glassOpacity: parseFloat(e.target.value) })}
              className="w-full accent-[var(--accent-primary)]"
            />
          </AdminField>

          <AdminField label={`Blur Intensity (${draft.blurIntensity}px)`}>
            <input
              type="range"
              min="4"
              max="28"
              step="1"
              value={draft.blurIntensity}
              onChange={(e) => setDraft({ ...draft, blurIntensity: parseInt(e.target.value, 10) })}
              className="w-full accent-[var(--accent-secondary)]"
            />
          </AdminField>

          <AdminField label={`Card Radius (${draft.borderRadius}px)`}>
            <input
              type="range"
              min="8"
              max="32"
              step="2"
              value={draft.borderRadius}
              onChange={(e) => setDraft({ ...draft, borderRadius: parseInt(e.target.value, 10) })}
              className="w-full accent-[var(--accent-primary)]"
            />
          </AdminField>

          <AdminField label="Animation Intensity">
            <select
              value={draft.animationIntensity}
              onChange={(e) =>
                setDraft({ ...draft, animationIntensity: e.target.value as AnimationIntensity })
              }
              className={ADMIN_INPUT_CLASS}
            >
              <option value="minimal" className="bg-[#151C2B]">Minimal (Reduced Motion)</option>
              <option value="balanced" className="bg-[#151C2B]">Balanced (Recommended)</option>
              <option value="dynamic" className="bg-[#151C2B]">Dynamic</option>
            </select>
          </AdminField>
        </div>

        {/* Live Glass Card Sample */}
        <div
          className="mt-6 p-5 border border-[var(--glass-border)] transition-all"
          style={{
            background: `rgba(255,255,255,${draft.glassOpacity})`,
            backdropFilter: `blur(${draft.blurIntensity}px)`,
            borderRadius: `${draft.borderRadius}px`,
          }}
        >
          <p className="font-heading font-semibold text-sm" style={{ color: draft.primaryAccent }}>
            Live Glass Surface Preview
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Click &ldquo;Save Changes&rdquo; below to apply this theme globally across both the portfolio and admin preview.
          </p>
        </div>
      </GlassCard>

      <SaveBar
        dirty={dirty}
        onSave={handleSave}
        onCancel={() => setDraft(structuredClone(data.theme))}
      />
    </div>
  );
};

import React from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Cpu,
  FolderKanban,
  Image,
  Palette,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { GlassCard } from '../../components/GlassCard';
import { usePortfolio } from '../../context/PortfolioContext';
import { AdminModuleId } from '../types';

interface DashboardOverviewProps {
  onNavigate: (module: AdminModuleId) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ onNavigate }) => {
  const { data } = usePortfolio();

  const visibleProjects = data.projects.filter((p) => p.visible).length;
  const visibleSkills = data.skills.filter((s) => s.visible).length;
  const visibleExperience = data.experience.filter((e) => e.visible).length;

  const stats = [
    {
      label: 'Total Projects',
      value: data.projects.length,
      sub: `${visibleProjects} visible on site`,
      icon: FolderKanban,
      target: 'projects' as AdminModuleId,
    },
    {
      label: 'Skills Configured',
      value: data.skills.length,
      sub: `${visibleSkills} active skills`,
      icon: Cpu,
      target: 'skills' as AdminModuleId,
    },
    {
      label: 'Experience Entries',
      value: data.experience.length,
      sub: `${visibleExperience} visible timeline items`,
      icon: Briefcase,
      target: 'experience' as AdminModuleId,
    },
    {
      label: 'Media Assets',
      value: data.media.length,
      sub: 'Profiles & project previews',
      icon: Image,
      target: 'media' as AdminModuleId,
    },
  ];

  const shortcuts: Array<{ label: string; desc: string; id: AdminModuleId; icon: React.ComponentType<{ className?: string }> }> = [
    { label: 'Edit Hero Section', desc: 'Headline, CTAs & identity panel', id: 'hero', icon: Sparkles },
    { label: 'Manage Projects', desc: 'Add, reorder, or update live URLs', id: 'projects', icon: FolderKanban },
    { label: 'Customize Theme', desc: 'Colors, glass opacity & blur', id: 'theme', icon: Palette },
    { label: 'Security & Password', desc: 'Change password & stealth mode', id: 'security', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <GlassCard hoverEffect={false} padding="p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium mb-3">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Website Status: Published (Frontend CMS Active)</span>
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Welcome, Aryan
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Manage every section, visual asset, theme variable, and SEO setting of your portfolio without editing code.
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-[var(--glass-border)] px-4 py-3 shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              Last Saved Timestamp
            </p>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] mt-1">
              <Clock className="w-4 h-4 text-[var(--accent-secondary)]" />
              {new Date(data.lastSavedAt).toLocaleString()}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => onNavigate(stat.target)}
              className="text-left cursor-pointer"
            >
              <GlassCard className="h-full">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">{stat.label}</span>
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/30 flex items-center justify-center text-[var(--accent-secondary)]">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <p className="font-heading text-3xl font-bold text-[var(--text-primary)] mt-3">
                  {stat.value}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{stat.sub}</p>
              </GlassCard>
            </button>
          );
        })}
      </div>

      {/* Quick Shortcuts & Recent Changes */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          <GlassCard hoverEffect={false} className="h-full">
            <h3 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-4">
              Quick Edit Shortcuts
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {shortcuts.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="p-4 rounded-2xl bg-white/[0.03] border border-[var(--glass-border)] hover:border-[var(--accent-primary)]/50 hover:bg-white/[0.06] text-left transition-all cursor-pointer"
                  >
                    <Icon className="w-5 h-5 text-[var(--accent-secondary)] mb-2" />
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>

        <div className="lg:col-span-6">
          <GlassCard hoverEffect={false} className="h-full">
            <h3 className="font-heading text-lg font-bold text-[var(--text-primary)] mb-4">
              Recent Changes
            </h3>
            {data.recentChanges.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">No edits recorded yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {data.recentChanges.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-[var(--glass-border)]"
                  >
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-[var(--accent-primary)]/20 text-[#DDD6FE] mb-1">
                        {log.module}
                      </span>
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                        {log.action}
                      </p>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)] shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

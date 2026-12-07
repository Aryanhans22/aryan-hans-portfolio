import React from 'react';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Compass,
  Cpu,
  Eye,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  HelpCircle,
  Image,
  LayoutDashboard,
  Mail,
  Palette,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { AdminModuleId } from '../types';

export interface SidebarNavItem {
  id: AdminModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ADMIN_SIDEBAR_ITEMS: SidebarNavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'hero', label: 'Hero Section', icon: Sparkles },
  { id: 'about', label: 'About Me', icon: UserCheck },
  { id: 'skills', label: 'Skills', icon: Cpu },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'faq', label: 'FAQ & Marquee', icon: HelpCircle },
  { id: 'contact', label: 'Contact Information', icon: Mail },
  { id: 'social', label: 'Social Links', icon: Share2 },
  { id: 'navigation', label: 'Navigation', icon: Compass },
  { id: 'seo', label: 'SEO Settings', icon: Globe },
  { id: 'theme', label: 'Theme Customization', icon: Palette },
  { id: 'media', label: 'Media Library', icon: Image },
  { id: 'resume', label: 'Resume Manager', icon: FileText },
  { id: 'security', label: 'Security & Password', icon: ShieldCheck },
  { id: 'preview', label: 'Preview Website', icon: Eye },
];

interface AdminSidebarProps {
  activeModule: AdminModuleId;
  onSelectModule: (id: AdminModuleId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeModule,
  onSelectModule,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarBody = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-[var(--glass-border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-full bg-gradient-to-b from-[#f2b93b] to-[#d68f0c] flex items-center justify-center text-[#0d0b09] font-bold text-xs shrink-0">
            AH
          </span>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-wider text-[var(--text-primary)] truncate">
                ARYAN CMS
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                Portfolio Control
              </p>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav Items */}
      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto p-3 space-y-1">
        {ADMIN_SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectModule(item.id);
                if (isMobile) onCloseMobile();
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[var(--accent-primary)]/25 to-[var(--accent-secondary)]/15 text-[var(--text-primary)] border border-[var(--accent-primary)]/40 shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon
                className={`w-4.5 h-4.5 shrink-0 ${
                  active ? 'text-[var(--accent-secondary)]' : ''
                }`}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 glass-surface-strong border-r border-[var(--glass-border)] transition-all duration-300 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {sidebarBody(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full glass-surface-strong border-r border-[var(--glass-border)] z-10">
            {sidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};

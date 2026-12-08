import React, { useEffect, useState } from 'react';
import { AdminHeader } from '../admin/components/AdminHeader';
import { AdminLogin } from '../admin/components/AdminLogin';
import { AdminSidebar } from '../admin/components/AdminSidebar';
import { ConfirmDialog } from '../admin/components/ConfirmDialog';
import { AboutManagerModule } from '../admin/modules/AboutManagerModule';
import { ContactManagerModule } from '../admin/modules/ContactManagerModule';
import { DashboardOverview } from '../admin/modules/DashboardOverview';
import { EducationManagerModule } from '../admin/modules/EducationManagerModule';
import { ExperienceManagerModule } from '../admin/modules/ExperienceManagerModule';
import { FaqManagerModule } from '../admin/modules/FaqManagerModule';
import { HeroManagerModule } from '../admin/modules/HeroManagerModule';
import { MediaLibraryModule } from '../admin/modules/MediaLibraryModule';
import { NavigationManagerModule } from '../admin/modules/NavigationManagerModule';
import { PreviewWebsiteModule } from '../admin/modules/PreviewWebsiteModule';
import { ProjectsManagerModule } from '../admin/modules/ProjectsManagerModule';
import { ResumeManagerModule } from '../admin/modules/ResumeManagerModule';
import { SecuritySettingsModule } from '../admin/modules/SecuritySettingsModule';
import { SeoManagerModule } from '../admin/modules/SeoManagerModule';
import { SkillsManagerModule } from '../admin/modules/SkillsManagerModule';
import { SocialLinksManagerModule } from '../admin/modules/SocialLinksManagerModule';
import { ThemeCustomizerModule } from '../admin/modules/ThemeCustomizerModule';
import { WebsiteSettingsModule } from '../admin/modules/WebsiteSettingsModule';
import { AdminModuleId } from '../admin/types';
import { AmbientBackground } from '../components/AmbientBackground';
import { usePortfolio } from '../context/PortfolioContext';

export const AdminPage: React.FC = () => {
  const { data, adminSession, resetToDefault, logoutAdmin, addToast } = usePortfolio();
  const [activeModule, setActiveModule] = useState<AdminModuleId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Idle auto-lock timer when authenticated
  useEffect(() => {
    const minutes = data.settings.autoLockMinutes;
    if (!adminSession?.authenticated || !minutes || minutes <= 0) return;

    let timeoutId = 0;
    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        logoutAdmin();
        addToast({
          type: 'warning',
          title: 'Session Locked',
          description: `Locked automatically after ${minutes} minutes of inactivity.`,
        });
      }, minutes * 60 * 1000);
    };

    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [adminSession?.authenticated, data.settings.autoLockMinutes, logoutAdmin, addToast]);

  if (!adminSession?.authenticated) {
    return <AdminLogin />;
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardOverview onNavigate={setActiveModule} />;
      case 'settings':
        return <WebsiteSettingsModule />;
      case 'hero':
        return <HeroManagerModule />;
      case 'about':
        return <AboutManagerModule />;
      case 'skills':
        return <SkillsManagerModule />;
      case 'experience':
        return <ExperienceManagerModule />;
      case 'projects':
        return <ProjectsManagerModule />;
      case 'education':
        return <EducationManagerModule />;
      case 'faq':
        return <FaqManagerModule />;
      case 'contact':
        return <ContactManagerModule />;
      case 'social':
        return <SocialLinksManagerModule />;
      case 'navigation':
        return <NavigationManagerModule />;
      case 'seo':
        return <SeoManagerModule />;
      case 'theme':
        return <ThemeCustomizerModule />;
      case 'media':
        return <MediaLibraryModule />;
      case 'resume':
        return <ResumeManagerModule />;
      case 'security':
        return <SecuritySettingsModule />;
      case 'preview':
        return <PreviewWebsiteModule />;
      default:
        return <DashboardOverview onNavigate={setActiveModule} />;
    }
  };

  return (
    <div className="relative min-h-screen flex">
      <AmbientBackground />

      <AdminSidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <AdminHeader
          activeModule={activeModule}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onRequestReset={() => setResetConfirmOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {renderModule()}
        </main>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Portfolio to Default"
        message="This will erase all custom edits, uploaded media, and theme tweaks in browser storage and Netlify Cloud Storage and restore Aryan Hans's original resume content. Continue?"
        confirmLabel="Reset Everything"
        onConfirm={() => {
          resetToDefault();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
};

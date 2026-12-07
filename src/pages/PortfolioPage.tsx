import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AmbientBackground } from '../components/AmbientBackground';
import { Footer } from '../components/Footer';
import { LoadingScreen } from '../components/LoadingScreen';
import { Navigation } from '../components/Navigation';
import { usePortfolio } from '../context/PortfolioContext';
import { useSmoothScroll } from '../hooks/useSmoothScroll';
import { AboutSection } from '../sections/AboutSection';
import { ContactSection } from '../sections/ContactSection';
import { EducationSection } from '../sections/EducationSection';
import { ExperienceSection } from '../sections/ExperienceSection';
import { FaqSection } from '../sections/FaqSection';
import { FinalCtaSection } from '../sections/FinalCtaSection';
import { HeroSection } from '../sections/HeroSection';
import { LeadershipSection } from '../sections/LeadershipSection';
import { ProjectsSection } from '../sections/ProjectsSection';
import { SkillsSection } from '../sections/SkillsSection';
import { StatsAndMarqueeSection } from '../sections/StatsAndMarqueeSection';

export const PortfolioPage: React.FC = () => {
  const { data } = usePortfolio();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState<boolean>(data.settings.loadingAnimationEnabled);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const { scrollToTarget } = useSmoothScroll(data.theme.animationIntensity !== 'minimal');

  // Discreet keyboard shortcut (Ctrl+Shift+A) to open Admin CMS even when public links are hidden
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigate('/admin');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  useEffect(() => {
    if (!data.settings.loadingAnimationEnabled) {
      setIsLoading(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setIsLoading(false);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [data.settings.loadingAnimationEnabled]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 520);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col">
      <AnimatePresence>
        {isLoading && <LoadingScreen logoText={data.settings.logoText} />}
      </AnimatePresence>

      <AmbientBackground />
      <Navigation onNavigateTarget={scrollToTarget} />

      <main className="flex-1">
        <HeroSection onNavigateTarget={scrollToTarget} />
        <StatsAndMarqueeSection onNavigateTarget={scrollToTarget} />
        <AboutSection />
        <SkillsSection />
        <ExperienceSection />
        <ProjectsSection />
        <EducationSection />
        <LeadershipSection />
        <FaqSection />
        <ContactSection />
        <FinalCtaSection onNavigateTarget={scrollToTarget} />
      </main>

      <Footer onNavigateTarget={scrollToTarget} />

      {/* Smooth Back-to-Top Floating Button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 12 }}
            whileHover={{ y: -2 }}
            type="button"
            onClick={() => scrollToTarget('#home')}
            aria-label="Scroll back to top"
            className="fixed bottom-5 right-5 z-40 w-10 h-10 rounded-full glass-surface-strong flex items-center justify-center text-[var(--accent-primary)] hover:border-[var(--accent-primary)]/50 transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

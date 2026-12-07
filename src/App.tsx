import React, { Suspense, lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoadingScreen } from './components/LoadingScreen';
import { ToastNotification } from './components/ToastNotification';
import { PortfolioProvider } from './context/PortfolioContext';
import { PortfolioPage } from './pages/PortfolioPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage })),
);

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <PortfolioProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingScreen logoText="ARYAN HANS" />}>
            <Routes>
              <Route path="/" element={<PortfolioPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <ToastNotification />
        </BrowserRouter>
      </PortfolioProvider>
    </MotionConfig>
  );
};

export default App;

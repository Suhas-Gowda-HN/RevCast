import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Landing } from './pages/Landing';
import { Auth } from './pages/Auth';
import { Datasets } from './pages/Datasets';
import { UploadWizard } from './pages/UploadWizard';
import { ForecastWorkspace } from './pages/ForecastWorkspace';
import { Scenario } from './pages/Scenario';
import { DesignSystem } from './pages/DesignSystem';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5 // 5 minutes
    }
  }
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/datasets" element={<Datasets />} />
          <Route path="/upload" element={<UploadWizard />} />
          <Route path="/workspace" element={<ForecastWorkspace />} />
          <Route path="/scenario" element={<Scenario />} />
          <Route path="/design" element={<DesignSystem />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

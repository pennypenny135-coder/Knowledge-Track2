import { useState } from 'react';
import { AppProvider } from '@/lib/AppContext';
import { Layout, type Page } from '@/components/shared/Layout';
import { DashboardPage } from '@/components/dashboard/DashboardPage';
import { KnowledgeBasesPage } from '@/components/knowledge-base/KnowledgeBasesPage';
import { KnowledgeTreePage } from '@/components/knowledge-tree/KnowledgeTreePage';
import { LearnersPage } from '@/components/learners/LearnersPage';
import { ProgressPage } from '@/components/progress/ProgressPage';
import { ProgressMatrixPage } from '@/components/progress/ProgressMatrixPage';
import { ReportsPage } from '@/components/reports/ReportsPage';
import { SettingsPage } from '@/components/settings/SettingsPage';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  const handleNavigate = (page: Page) => {
    setCurrentPage(page);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'knowledge-bases':
        return <KnowledgeBasesPage onNavigate={handleNavigate} />;
      case 'knowledge-tree':
        return <KnowledgeTreePage />;
      case 'learners':
        return <LearnersPage />;
      case 'progress':
        return <ProgressPage />;
      case 'matrix':
        return <ProgressMatrixPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <AppProvider>
      <Layout currentPage={currentPage} onNavigate={handleNavigate}>
        {renderPage()}
      </Layout>
    </AppProvider>
  );
}

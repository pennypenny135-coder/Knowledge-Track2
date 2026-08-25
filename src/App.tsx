import { useState } from 'react';
import { Layout } from './components/shared/Layout';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { KnowledgeBasesPage } from './components/knowledge-base/KnowledgeBasesPage';
import { KnowledgeTreePage } from './components/knowledge-tree/KnowledgeTreePage';
import { LearnersPage } from './components/learners/LearnersPage';
import { ProgressPage } from './components/progress/ProgressPage';
import { ReportsPage } from './components/reports/ReportsPage';
import { SettingsPage } from './components/settings/SettingsPage';
import { AppProvider } from './lib/AppContext';

type Page = 
  | 'dashboard' 
  | 'knowledge-bases' 
  | 'knowledge-tree' 
  | 'learners' 
  | 'progress' 
  | 'reports' 
  | 'settings';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'knowledge-bases':
        return <KnowledgeBasesPage />;
      case 'knowledge-tree':
        return <KnowledgeTreePage />;
      case 'learners':
        return <LearnersPage />;
      case 'progress':
        return <ProgressPage />;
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
      <Layout currentPage={currentPage} onNavigate={(page: any) => setCurrentPage(page as Page)}>
        {renderPage()}
      </Layout>
    </AppProvider>
  );
}

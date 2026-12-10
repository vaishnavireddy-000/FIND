import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { AuthPages } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { ReportItemPage } from './pages/ReportItemPage';
import { BrowseItemsPage, ItemDetailPage } from './pages/BrowseAndDetailPages';
import { MatchesPage } from './pages/MatchesPage';
import { VerificationPage } from './pages/VerificationPage';
import { MessagesPage, NotificationsPage } from './pages/MessagesAndNotificationsPages';
import { RecoveryPage } from './pages/RecoveryPage';
import {
  HelpAndSupportPage,
  ProfilePage,
  SettingsPage,
} from './pages/ProfileSettingsHelpPages';
import {
  AdminDashboardPage,
  AnalyticsDashboardPage,
} from './pages/AdminAndAnalyticsPages';

function RouteView() {
  const { route } = useApp();

  switch (route) {
    case 'landing':
      return <LandingPage />;
    case 'login':
      return <AuthPages mode="login" />;
    case 'register':
      return <AuthPages mode="register" />;
    case 'dashboard':
      return <DashboardPage />;
    case 'report-lost':
      return <ReportItemPage itemType="lost" />;
    case 'report-found':
      return <ReportItemPage itemType="found" />;
    case 'browse-lost':
      return <BrowseItemsPage itemType="lost" />;
    case 'browse-found':
      return <BrowseItemsPage itemType="found" />;
    case 'matches':
      return <MatchesPage />;
    case 'item-detail':
      return <ItemDetailPage />;
    case 'verification':
      return <VerificationPage />;
    case 'messages':
      return <MessagesPage />;
    case 'notifications':
      return <NotificationsPage />;
    case 'recovery':
      return <RecoveryPage />;
    case 'profile':
      return <ProfilePage />;
    case 'admin':
      return <AdminDashboardPage />;
    case 'analytics':
      return <AnalyticsDashboardPage />;
    case 'settings':
      return <SettingsPage />;
    case 'help':
      return <HelpAndSupportPage />;
    default:
      return <LandingPage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <Layout>
          <RouteView />
        </Layout>
      </AppProvider>
    </ErrorBoundary>
  );
}

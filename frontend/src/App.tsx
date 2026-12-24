import { Alert, Button, ConfigProvider, Spin } from 'antd';
import { lazy, Suspense, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { useData } from './hooks/useData';
import type { User } from './models/eventTracker';
import { EventsPage } from './pages/EventsPage';
import { OrganizerPage } from './pages/OrganizerPage';
import { authApi } from './services/api';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const EventFormPage = lazy(() => import('./pages/EventFormPage'));
const OrganizerEventPage = lazy(() => import('./pages/OrganizerEventPage'));
const TicketsPage = lazy(() => import('./pages/TicketsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));

export function App() {
  const { data, error, loading, reload } = useData(authApi.session);
  const [sessionUser, setSessionUser] = useState<User | null>();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const user = sessionUser === undefined ? data ?? null : sessionUser;
  const organizer = user?.role === 'ORGANIZER';
  const start = organizer ? '/organizer' : '/events';

  async function signOut() {
    setSigningOut(true);
    setSignOutError(false);
    try {
      await authApi.logout();
      setSessionUser(null);
    } catch {
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#205dc7', borderRadius: 8, fontFamily: '"Segoe UI", Arial, sans-serif', controlHeight: 40 } }}>
      <AppShell user={user} signingOut={signingOut} onSignOut={() => void signOut()}>
        {signOutError && <Alert type="error" showIcon message="Не удалось завершить сеанс. Повторите попытку." />}
        {loading ? <div className="loading-panel"><Spin /></div> : error != null ? (
          <Alert type="error" showIcon message="Не удалось подключиться к серверу" action={<Button onClick={reload}>Повторить</Button>} />
        ) : (
          <Suspense fallback={<div className="loading-panel"><Spin /></div>}>
            <Routes>
              <Route path="/" element={<Navigate to={start} replace />} />
              <Route path="/login" element={user ? <Navigate to={start} replace /> : <AuthPage key="login" registering={false} onSignIn={setSessionUser} />} />
              <Route path="/register" element={user ? <Navigate to={start} replace /> : <AuthPage key="register" registering onSignIn={setSessionUser} />} />
              <Route path="/events" element={<EventsPage user={user} />} />
              <Route path="/tickets" element={user?.role === 'VISITOR' ? <TicketsPage /> : <Navigate to={user ? start : '/login'} replace />} />
              <Route path="/tickets/:ticketId" element={user?.role === 'VISITOR' ? <TicketsPage /> : <Navigate to={user ? start : '/login'} replace />} />
              <Route path="/organizer" element={organizer ? <OrganizerPage /> : <Navigate to={user ? start : '/login'} replace />} />
              <Route path="/organizer/reports" element={organizer ? <ReportsPage /> : <Navigate to={user ? start : '/login'} replace />} />
              <Route path="/organizer/new" element={organizer ? <EventFormPage /> : <Navigate to={user ? start : '/login'} replace />} />
              <Route path="/organizer/:eventId" element={organizer ? <OrganizerEventPage /> : <Navigate to={user ? start : '/login'} replace />} />
              <Route path="/organizer/:eventId/edit" element={organizer ? <EventFormPage /> : <Navigate to={user ? start : '/login'} replace />} />
              <Route path="*" element={<Navigate to={start} replace />} />
            </Routes>
          </Suspense>
        )}
      </AppShell>
    </ConfigProvider>
  );
}

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/auth';
import OfflineBanner from './components/OfflineBanner';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TotemPage from './pages/TotemPage';
import LogsPage from './pages/LogsPage';
import AlertsPage from './pages/AlertsPage';
import UsersPage from './pages/UsersPage';
import LocatorPage from './pages/LocatorPage';

function PrivateRoute({ children, adminOnly, permKey }) {
  const { token, user } = useAuthStore();
  const hasPerm = permKey
    ? user?.role === 'admin' || !!user?.permissions?.[permKey]
    : true;

  if (!token) return <Navigate to="/login" replace />;
  if (adminOnly && user?.role !== 'admin') return <Navigate to="/" replace />;
  if (permKey && !hasPerm) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <OfflineBanner />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="totems/:deviceId" element={<TotemPage />} />
          <Route path="logs" element={<PrivateRoute permKey="canViewLogs"><LogsPage /></PrivateRoute>} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="locator" element={<PrivateRoute adminOnly><LocatorPage /></PrivateRoute>} />
          <Route path="users" element={<PrivateRoute adminOnly><UsersPage /></PrivateRoute>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
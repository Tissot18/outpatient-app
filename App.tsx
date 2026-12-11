import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './services/auth';
import AuthGate from './components/AuthGate';
import PageLayout from './components/PageLayout';
import RoleGate from './pages/RoleGate';
import RootRedirect from './pages/RootRedirect';
import Dashboard from './components/Dashboard';
import FindDoctors from './pages/FindDoctors';
import AppointmentsPage from './pages/AppointmentsPage';
import ConsultationsPage from './pages/ConsultationsPage';
import AvailabilityPage from './pages/AvailabilityPage';
import UsersPage from './pages/UsersPage';
import ProfilePage from './pages/ProfilePage';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AuthGate>
          <Routes>
            <Route element={<PageLayout />}>
              <Route index element={<RootRedirect />} />
              <Route
                path="/dashboard"
                element={<RoleGate path="/dashboard"><Dashboard /></RoleGate>}
              />
              <Route
                path="/doctors"
                element={<RoleGate path="/doctors"><FindDoctors /></RoleGate>}
              />
              <Route
                path="/appointments"
                element={<RoleGate path="/appointments"><AppointmentsPage /></RoleGate>}
              />
              <Route
                path="/consultations"
                element={<RoleGate path="/consultations"><ConsultationsPage /></RoleGate>}
              />
              <Route
                path="/availability"
                element={<RoleGate path="/availability"><AvailabilityPage /></RoleGate>}
              />
              <Route
                path="/users"
                element={<RoleGate path="/users"><UsersPage /></RoleGate>}
              />
              <Route
                path="/profile"
                element={<RoleGate path="/profile"><ProfilePage /></RoleGate>}
              />
              <Route path="*" element={<RootRedirect />} />
            </Route>
          </Routes>
        </AuthGate>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
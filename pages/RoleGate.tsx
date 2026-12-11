import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';

const ROLE_ACCESS: Record<string, string[]> = {
  '/dashboard':     ['patient', 'doctor', 'admin'],
  '/doctors':       ['patient', 'doctor'],
  '/appointments':  ['patient', 'doctor', 'admin'],
  '/consultations': ['patient', 'doctor'],
  '/availability':  ['doctor'],
  '/users':         ['admin'],
  '/profile':       ['patient', 'doctor', 'admin'],
};

const RoleGate: React.FC<{ path: string; children: React.ReactNode }> = ({ path, children }) => {
  const { profile } = useAuth();
  const allowed = ROLE_ACCESS[path] ?? [];
  if (!profile?.role || !allowed.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
};

export default RoleGate;
import React, { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import NotificationBell from './NotificationBell';
import ChatWidget from './ChatWidget';
import { useAuth } from '../services/auth';

const PATH_TO_LABEL: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/doctors': 'Find Doctors',
  '/appointments': 'Appointments',
  '/consultations': 'Consultations',
  '/availability': 'My Availability',
  '/users': 'User Management',
  '/profile': 'My Profile',
};

const PageLayout: React.FC = () => {
  const { profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pageLabel = PATH_TO_LABEL[location.pathname] ?? 'Dashboard';

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-12 overflow-y-auto max-h-screen">
        <header className="flex items-center justify-between gap-2 mb-5 sm:mb-10">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-50 shrink-0"
              aria-label="Open menu"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </button>
            <div className="min-w-0">
              <p className="hidden sm:block text-xs text-slate-400 uppercase tracking-widest font-bold">
                Outpatient Scheduling System
              </p>
              <h1 className="text-lg sm:text-3xl font-bold text-slate-900 truncate leading-tight">
                {pageLabel}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell />
            <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm sm:hidden">
              {(profile?.full_name || 'U').charAt(0)}
            </div>
            <div className="hidden sm:flex items-center gap-3 bg-white pl-2 pr-4 py-1.5 rounded-full border border-slate-200">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                {(profile?.full_name || 'U').charAt(0)}
              </div>
              <span className="text-sm font-semibold text-slate-700 max-w-[100px] truncate">
                {profile?.full_name || 'User'}
              </span>
            </div>
          </div>
        </header>

        <div className="animate-in fade-in duration-500">
          <Outlet />
        </div>
      </main>

      <ChatWidget />
    </div>
  );
};

export default PageLayout;
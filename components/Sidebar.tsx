import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../services/auth';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

type IconProps = { className?: string };

const Icon = {
  Dashboard: ({ className }: IconProps) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  ),
  Stethoscope: ({ className }: IconProps) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 3v6a5 5 0 0 0 10 0V3" />
      <path d="M4 3H2M14 3h2" />
      <path d="M9 14v3a4 4 0 0 0 8 0v-3" />
      <circle cx="19" cy="11" r="2" />
    </svg>
  ),
  Calendar: ({ className }: IconProps) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  ),
  Clipboard: ({ className }: IconProps) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M9 12h6M9 16h4" />
    </svg>
  ),
  Clock: ({ className }: IconProps) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  ),
  Users: ({ className }: IconProps) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  User: ({ className }: IconProps) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </svg>
  ),
  Logout: ({ className }: IconProps) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  ),
};

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { profile, signOut } = useAuth();

  const sections = [
    {
      label: 'Main',
      items: [
        { to: '/dashboard',     label: 'Dashboard',       Icon: Icon.Dashboard,   roles: ['patient', 'doctor', 'admin'] },
        { to: '/doctors',       label: 'Find Doctors',    Icon: Icon.Stethoscope, roles: ['patient', 'doctor'] },
        { to: '/appointments',  label: 'Appointments',    Icon: Icon.Calendar,    roles: ['patient', 'doctor', 'admin'] },
      ],
    },
    {
      label: 'Care',
      items: [
        { to: '/consultations', label: 'Consultations',   Icon: Icon.Clipboard,   roles: ['patient', 'doctor'] },
        { to: '/availability',  label: 'My Availability', Icon: Icon.Clock,       roles: ['doctor'] },
      ],
    },
    {
      label: 'Manage',
      items: [
        { to: '/users',         label: 'Users',           Icon: Icon.Users,       roles: ['admin'] },
        { to: '/profile',       label: 'Profile',         Icon: Icon.User,        roles: ['patient', 'doctor', 'admin'] },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-30 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`
          fixed lg:sticky lg:top-0 inset-y-0 left-0 z-40
          w-60 bg-white border-r border-slate-200
          h-screen flex flex-col
          transform transition-transform duration-200
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21l7.78-7.55 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-semibold text-sm text-slate-800 leading-tight truncate">
              Outpatient
            </h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold leading-tight">
              Scheduling System
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 lg:hidden shrink-0"
            aria-label="Close menu"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 overflow-y-auto">
          {sections.map((section) => {
            const visible = section.items.filter(item =>
              profile?.role ? item.roles.includes(profile.role) : false
            );
            if (visible.length === 0) return null;
            return (
              <div key={section.label} className="mb-5 last:mb-0">
                <p className="ui-label px-3 mb-2">{section.label}</p>
                <div className="space-y-0.5">
                  {visible.map((item) => {
                    const ItemIcon = item.Icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={onClose}
                        className={({ isActive }) =>
                          `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors text-left ${
                            isActive
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'text-slate-600 hover:bg-slate-50'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <ItemIcon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                            <span className={`text-sm truncate ${isActive ? 'font-semibold' : 'font-medium'}`}>
                              {item.label}
                            </span>
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-semibold text-xs shrink-0">
              {(profile?.full_name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-700 truncate leading-tight">
                {profile?.full_name || 'User'}
              </p>
              <p className="text-[10px] text-slate-400 capitalize font-semibold uppercase tracking-wider leading-tight">
                {profile?.role || '—'}
              </p>
            </div>
          </div>
          <button
            onClick={() => signOut()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium text-xs hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
          >
            <Icon.Logout className="w-3.5 h-3.5" />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
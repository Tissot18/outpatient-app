import React, { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../services/auth';
import Card from './Card';
import StatusChip from './StatusChip';
import {
  fetchGlobalStats,
  fetchPatientStats,
  fetchDoctorStats,
  fetchWeekdayTraffic,
  fetchRecentAppointments,
  GlobalStats,
  PatientStats,
  DoctorStats,
  WeekdayPoint,
  AppointmentPreview,
} from '../services/stats';

const Dashboard: React.FC = () => {
  const { profile, user } = useAuth();
  const [global, setGlobal] = useState<GlobalStats | null>(null);
  const [patientStats, setPatientStats] = useState<PatientStats | null>(null);
  const [doctorStats, setDoctorStats] = useState<DoctorStats | null>(null);
  const [traffic, setTraffic] = useState<WeekdayPoint[]>([]);
  const [recent, setRecent] = useState<AppointmentPreview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile || !user) return;
    async function load() {
      try {
        const role = profile!.role;
        const uid = user!.id;
        const [t, r] = await Promise.all([
          fetchWeekdayTraffic(role, uid),
          fetchRecentAppointments(role, uid),
        ]);
        setTraffic(t);
        setRecent(r);

        if (role === 'patient') {
          setPatientStats(await fetchPatientStats(uid));
        } else if (role === 'doctor') {
          setDoctorStats(await fetchDoctorStats(uid));
        } else {
          setGlobal(await fetchGlobalStats());
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [profile?.id, user?.id]);

  const statCards = (() => {
    if (profile?.role === 'patient' && patientStats) {
      return [
        { label: 'Upcoming', value: patientStats.upcoming, change: 'Ahead', tone: 'indigo' as const },
        { label: 'Pending', value: patientStats.pending, change: 'Awaiting', tone: 'warning' as const },
        { label: 'Completed', value: patientStats.completed, change: 'Past', tone: 'success' as const },
        { label: 'Cancelled', value: patientStats.cancelled, change: 'Total', tone: 'neutral' as const },
      ];
    }
    if (profile?.role === 'doctor' && doctorStats) {
      return [
        { label: "Today's Schedule", value: doctorStats.todayCount, change: 'Today', tone: 'indigo' as const },
        { label: 'Pending', value: doctorStats.pendingConfirmations, change: 'Action', tone: 'warning' as const },
        { label: 'Patients Seen', value: doctorStats.totalPatientsSeen, change: 'Unique', tone: 'success' as const },
        { label: 'Next 7 Days', value: doctorStats.upcomingThisWeek, change: 'Upcoming', tone: 'info' as const },
      ];
    }
    return [
      { label: 'Total Appointments', value: global?.totalAppointments ?? '—', change: global ? `${global.pendingAppointments} pending` : '', tone: 'indigo' as const },
      { label: 'Active Doctors', value: global?.activeDoctors ?? '—', change: 'Registered', tone: 'success' as const },
      { label: 'Patients', value: global?.totalPatients ?? '—', change: 'Registered', tone: 'warning' as const },
      { label: 'Pending', value: global?.pendingAppointments ?? '—', change: 'Awaiting', tone: 'info' as const },
    ];
  })();

  const totalTraffic = traffic.reduce((s, p) => s + p.count, 0);
  const hasEnoughData = totalTraffic >= 3;

  const statusTone = (s: string) =>
    s === 'completed' ? 'success' :
    s === 'confirmed' ? 'indigo' :
    s === 'pending' ? 'warning' :
    s === 'cancelled' ? 'danger' : 'neutral';

  // Full name — keeps "Dr." prefix
  const greetingName = profile?.full_name || profile?.role || 'user';

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="ui-label mb-1">Overview</p>
          <h2 className="ui-heading text-lg sm:text-2xl truncate">
            Welcome back, {greetingName}
          </h2>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((stat, idx) => (
          <Card key={idx} tile className="flex flex-col gap-2">
            <p className="ui-label">{stat.label}</p>
            <div className="flex items-end justify-between gap-2">
              <span className="text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums leading-none">
                {stat.value}
              </span>
              {stat.change && (
                <StatusChip label={stat.change} tone={stat.tone} />
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Chart + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="ui-label mb-1">Trend</p>
              <h3 className="ui-heading text-base">
                {profile?.role === 'patient' ? 'Your visits by day' :
                 profile?.role === 'doctor' ? 'Appointments by day' :
                 'Appointments by day'}
              </h3>
            </div>
          </div>

          {loading ? (
            <div className="h-56 flex items-center justify-center text-slate-400 text-sm">
              Loading…
            </div>
          ) : !hasEnoughData ? (
            <div className="h-56 flex flex-col items-center justify-center text-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3v18h18" />
                  <path d="M7 14l4-4 4 4 5-6" />
                </svg>
              </div>
              <p className="text-slate-600 text-sm font-medium">Not enough data yet</p>
              <p className="text-slate-400 text-xs max-w-[220px]">
                At least 3 appointments are needed to show a trend.
              </p>
            </div>
          ) : (
            <div className="h-56 -ml-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={traffic}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} width={28} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 15px -3px rgb(15 23 42 / 0.08)',
                      fontSize: 12,
                      padding: '8px 12px',
                    }}
                  />
                  <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCount)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="ui-label mb-1">Latest</p>
              <h3 className="ui-heading text-base">
                {profile?.role === 'patient' ? 'Your recent appointments' :
                 profile?.role === 'doctor' ? 'Recent visits with you' :
                 'Recent appointments'}
              </h3>
            </div>
          </div>

          {loading ? (
            <div className="text-slate-400 text-sm">Loading…</div>
          ) : recent.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </div>
              <p className="text-slate-600 text-sm font-medium">No appointments yet</p>
              <p className="text-slate-400 text-xs max-w-[220px]">
                {profile?.role === 'patient' ? 'Book one from Find Doctors.' : 'Assigned appointments will show up here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 -mx-5 sm:-mx-6">
              {recent.map(apt => (
                <div key={apt.id} className="flex items-center gap-3 px-5 sm:px-6 py-3">
                  <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-semibold text-xs shrink-0">
                    {(profile?.role === 'patient' ? apt.doctor_name : apt.patient_name).charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-800 text-sm truncate leading-tight">
                      {profile?.role === 'patient' ? apt.doctor_name : apt.patient_name}
                    </p>
                    <p className="text-xs text-slate-400 truncate leading-tight mt-0.5">
                      {apt.specialty ?? 'General'} · {apt.date} · {apt.time}
                    </p>
                  </div>
                  <StatusChip label={apt.status} tone={statusTone(apt.status)} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
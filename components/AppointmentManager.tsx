import React, { useEffect, useState } from 'react';
import { useAuth } from '../services/auth';
import Card from './Card';
import StatusChip from './StatusChip';
import {
  fetchAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
  AppointmentRow,
  AppointmentStatus,
} from '../services/appointments';
import { createNotification } from '../services/notifications';
import { generateReminderText } from '../services/geminiService';

type LegacyAppointment = {
  id: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  doctorName: string;
  specialty: string;
  date: string;
  time: string;
  status: AppointmentStatus;
};

const statusTone = (s: AppointmentStatus) =>
  s === 'completed' ? 'success' :
  s === 'confirmed' ? 'indigo' :
  s === 'pending' ? 'warning' :
  s === 'cancelled' ? 'danger' : 'neutral';

const AppointmentManager: React.FC = () => {
  const { profile } = useAuth();
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ msg: string; type: 'success' | 'info' } | null>(null);
  const [reschedulingApt, setReschedulingApt] = useState<AppointmentRow | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  const isDoctorOrAdmin = profile?.role === 'doctor' || profile?.role === 'admin';

  const showToast = (msg: string, type: 'success' | 'info' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setAppointments(await fetchAppointments());
    } catch (e: any) {
      setError(e.message ?? 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendReminder = async (apt: AppointmentRow, medium: 'SMS' | 'Email' | 'Both') => {
    setLoadingId(apt.id);
    const legacy: LegacyAppointment = {
      id: apt.id,
      patientName: apt.patient_name ?? 'Patient',
      patientEmail: apt.patient_email ?? '',
      patientPhone: '',
      doctorName: apt.doctor_name ?? 'Doctor',
      specialty: apt.specialty ?? '',
      date: apt.date,
      time: apt.time,
      status: apt.status,
    };
    const reminderText = await generateReminderText(legacy as any, medium === 'Both' ? 'Email' : medium);
    await new Promise((r) => setTimeout(r, 900));
    setLoadingId(null);
    showToast(`${medium} reminder prepared for ${legacy.patientName}.`);
    console.log(`[SIMULATED ${medium}] ${reminderText}`);
  };

  const handleReschedule = async () => {
    if (!reschedulingApt || !newDate || !newTime) return;
    try {
      await rescheduleAppointment(reschedulingApt.id, newDate, newTime);
      try {
        await createNotification({
          user_id: reschedulingApt.patient_id,
          title: 'Appointment rescheduled',
          body: `Your appointment on ${newDate} at ${newTime} has been rescheduled.`,
        });
      } catch (err) { console.warn('notify failed', err); }
      showToast(`Rescheduled to ${newDate} at ${newTime}.`);
      setReschedulingApt(null);
      setNewDate('');
      setNewTime('');
      await load();
    } catch (e: any) {
      showToast(e.message ?? 'Reschedule failed', 'info');
    }
  };

  const handleStatusChange = async (apt: AppointmentRow, status: AppointmentStatus) => {
    try {
      await updateAppointmentStatus(apt.id, status);
      try {
        await createNotification({
          user_id: apt.patient_id,
          title: `Appointment ${status}`,
          body: `Your appointment with ${apt.doctor_name ?? 'the doctor'} on ${apt.date} at ${apt.time} is now ${status}.`,
        });
      } catch (err) { console.warn('notify failed', err); }
      showToast(`Status updated to ${status}.`);
      await load();
    } catch (e: any) {
      showToast(e.message ?? 'Update failed', 'info');
    }
  };

  const renderActions = (apt: AppointmentRow, compact = false) => (
    <div className={`flex ${compact ? 'flex-wrap' : 'justify-end'} gap-2`}>
      {isDoctorOrAdmin && apt.status === 'pending' && (
        <button
          onClick={() => handleStatusChange(apt, 'confirmed')}
          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 transition-colors"
        >
          Confirm
        </button>
      )}
      {isDoctorOrAdmin && apt.status === 'confirmed' && (
        <button
          onClick={() => handleStatusChange(apt, 'completed')}
          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 hover:bg-indigo-100 transition-colors"
        >
          Complete
        </button>
      )}
      {isDoctorOrAdmin && apt.status !== 'cancelled' && (
        <button
          onClick={() => {
            setReschedulingApt(apt);
            setNewDate(apt.date);
            setNewTime(apt.time);
          }}
          title="Reschedule"
          aria-label="Reschedule"
          className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M23 4v6h-6" />
            <path d="M1 20v-6h6" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
            <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
          </svg>
        </button>
      )}
      {isDoctorOrAdmin && (
        <>
          <button
            disabled={loadingId === apt.id}
            onClick={() => sendReminder(apt, 'SMS')}
            title="Send SMS reminder"
            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors disabled:opacity-40"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </button>
          <button
            disabled={loadingId === apt.id}
            onClick={() => sendReminder(apt, 'Email')}
            title="Send email reminder"
            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-colors disabled:opacity-40"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="M22 6L12 13L2 6" />
            </svg>
          </button>
        </>
      )}
      {loadingId === apt.id && (
        <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {notification && (
        <div
          className={`fixed bottom-4 right-4 sm:bottom-8 sm:right-8 px-5 py-3 rounded-2xl shadow-lg text-white text-sm font-semibold z-50 ${
            notification.type === 'success' ? 'bg-emerald-600' : 'bg-indigo-600'
          }`}
        >
          {notification.msg}
        </div>
      )}

      {reschedulingApt && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-semibold text-slate-800">Reschedule visit</h3>
              <button
                onClick={() => setReschedulingApt(null)}
                className="text-slate-400 hover:text-slate-600 text-xl"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl">
                <p className="ui-label mb-1">Patient</p>
                <p className="font-semibold text-slate-800 text-sm">{reschedulingApt.patient_name}</p>
                <p className="text-xs text-indigo-600 mt-0.5">
                  {reschedulingApt.doctor_name} · {reschedulingApt.specialty}
                </p>
              </div>

              <div>
                <label className="ui-label block mb-2">New date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
              </div>

              <div>
                <label className="ui-label block mb-2">Time slot</label>
                <div className="grid grid-cols-2 gap-2">
                  {['09:00', '11:00', '14:00', '16:00'].map((t) => (
                    <button
                      key={t}
                      onClick={() => setNewTime(t)}
                      className={`p-2.5 rounded-xl border text-sm font-medium transition-all ${
                        newTime === t
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-5 bg-slate-50 flex gap-3">
              <button
                onClick={() => setReschedulingApt(null)}
                className="flex-1 ui-btn-ghost"
              >
                Cancel
              </button>
              <button
                disabled={!newDate || !newTime}
                onClick={handleReschedule}
                className="flex-1 ui-btn-primary"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="text-slate-500 text-sm sm:text-base">
        {isDoctorOrAdmin
          ? 'Manage patient visits and automated outreach.'
          : 'Your appointments.'}
      </p>

      <Card padded={false}>
        {loading ? (
          <div className="p-10 text-center text-slate-400 text-sm">Loading appointments…</div>
        ) : error ? (
          <div className="p-10 text-center text-red-500 text-sm">{error}</div>
        ) : appointments.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center text-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            </div>
            <p className="text-slate-600 text-sm font-medium">No appointments yet</p>
          </div>
        ) : (
          <>
            {/* Mobile: card list */}
            <div className="md:hidden divide-y divide-slate-100">
              {appointments.map((apt) => (
                <div key={apt.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{apt.patient_name}</p>
                      <p className="text-xs text-slate-400 truncate">{apt.patient_email}</p>
                    </div>
                    <StatusChip label={apt.status} tone={statusTone(apt.status)} />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="ui-label mb-1">Doctor</p>
                      <p className="text-slate-700 text-sm truncate">{apt.doctor_name}</p>
                    </div>
                    <div>
                      <p className="ui-label mb-1">Specialty</p>
                      <p className="text-indigo-600 text-sm truncate">{apt.specialty ?? '—'}</p>
                    </div>
                    <div>
                      <p className="ui-label mb-1">Date</p>
                      <p className="text-slate-700 text-sm">{apt.date}</p>
                    </div>
                    <div>
                      <p className="ui-label mb-1">Time</p>
                      <p className="text-slate-700 text-sm">{apt.time}</p>
                    </div>
                  </div>
                  {isDoctorOrAdmin && (
                    <div className="pt-1">{renderActions(apt, true)}</div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop: table */}
            <div className="hidden md:block">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-400 text-[11px] uppercase tracking-wider">
                    <th className="px-6 py-3 font-semibold">Patient</th>
                    <th className="px-6 py-3 font-semibold">Doctor / Specialty</th>
                    <th className="px-6 py-3 font-semibold">Schedule</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    {isDoctorOrAdmin && (
                      <th className="px-6 py-3 font-semibold text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800 text-sm">{apt.patient_name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{apt.patient_email}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-slate-700 text-sm">{apt.doctor_name}</div>
                        <div className="text-xs text-indigo-500 font-medium mt-0.5">{apt.specialty}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-slate-700 text-sm">{apt.date}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{apt.time}</div>
                      </td>
                      <td className="px-6 py-4">
                        <StatusChip label={apt.status} tone={statusTone(apt.status)} />
                      </td>
                      {isDoctorOrAdmin && (
                        <td className="px-6 py-4">{renderActions(apt)}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default AppointmentManager;
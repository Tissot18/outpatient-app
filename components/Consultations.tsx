import React, { useEffect, useState } from 'react';
import { useAuth } from '../services/auth';
import Card from './Card';
import StatusChip from './StatusChip';
import {
  fetchConsultations,
  createConsultation,
  fetchAppointmentsForConsultation,
  ConsultationRow,
  AppointmentOption,
} from '../services/consultations';

const Consultations: React.FC = () => {
  const { profile } = useAuth();
  const isDoctor = profile?.role === 'doctor' || profile?.role === 'admin';

  const [rows, setRows] = useState<ConsultationRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [selectedAppt, setSelectedAppt] = useState<AppointmentOption | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [prescription, setPrescription] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  async function load() {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const records = await fetchConsultations();
      setRows(records);

      if (isDoctor) {
        const appts = await fetchAppointmentsForConsultation(profile.id);
        const usedApptIds = new Set(
          records.map((c) => c.appointment_id).filter(Boolean) as string[]
        );
        setAppointments(appts.filter((a) => !usedApptIds.has(a.id)));
      }
    } catch (e: any) {
      setError(e.message ?? 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  async function handleSave() {
    if (!profile || !selectedAppt) return;
    if (!diagnosis.trim() || !treatment.trim()) {
      showToast('Diagnosis and treatment are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await createConsultation({
        patient_id: selectedAppt.patient_id,
        doctor_id: profile.id,
        appointment_id: selectedAppt.id,
        diagnosis: diagnosis.trim(),
        treatment: treatment.trim(),
        prescription: prescription.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      showToast('Consultation saved.');
      setShowForm(false);
      setSelectedAppt(null);
      setDiagnosis('');
      setTreatment('');
      setPrescription('');
      setNotes('');
      await load();
    } catch (e: any) {
      showToast(e.message ?? 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-4 right-4 sm:bottom-8 sm:right-8 px-5 py-3 rounded-2xl shadow-lg text-white text-sm font-semibold z-50 ${
            toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <p className="text-slate-500 text-sm sm:text-base">
          {isDoctor
            ? 'Write notes for your completed appointments.'
            : 'Your consultation history.'}
        </p>
        {isDoctor && (
          <button
            onClick={() => setShowForm((s) => !s)}
            className="ui-btn-primary text-sm"
          >
            {showForm ? 'Cancel' : '+ New Consultation'}
          </button>
        )}
      </div>

      {showForm && isDoctor && (
        <Card className="space-y-4">
          <div>
            <label className="ui-label block mb-2">Appointment</label>
            <select
              value={selectedAppt?.id ?? ''}
              onChange={(e) => {
                const found = appointments.find((a) => a.id === e.target.value) || null;
                setSelectedAppt(found);
              }}
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
            >
              <option value="">Select an appointment…</option>
              {appointments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.patient_name} — {a.date} {a.time} ({a.status})
                </option>
              ))}
            </select>
            {appointments.length === 0 && (
              <p className="text-xs text-slate-400 mt-2">
                No confirmed or completed appointments without a consultation yet.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="ui-label block mb-2">Diagnosis *</label>
              <textarea
                rows={3}
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm"
              />
            </div>
            <div>
              <label className="ui-label block mb-2">Treatment *</label>
              <textarea
                rows={3}
                value={treatment}
                onChange={(e) => setTreatment(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm"
              />
            </div>
          </div>

          <div>
            <label className="ui-label block mb-2">Prescription</label>
            <input
              type="text"
              value={prescription}
              onChange={(e) => setPrescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            />
          </div>

          <div>
            <label className="ui-label block mb-2">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving || !selectedAppt || !diagnosis.trim() || !treatment.trim()}
              className="ui-btn-primary"
            >
              {saving ? 'Saving…' : 'Save consultation'}
            </button>
          </div>
        </Card>
      )}

      <Card padded={false}>
        {loading ? (
          <div className="p-10 text-center text-slate-400 text-sm">Loading…</div>
        ) : error ? (
          <div className="p-10 text-center text-red-500 text-sm">{error}</div>
        ) : rows.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center text-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                <rect x="8" y="2" width="8" height="4" rx="1" />
              </svg>
            </div>
            <p className="text-slate-600 text-sm font-medium">No consultations yet</p>
            <p className="text-slate-400 text-xs max-w-[260px]">
              {isDoctor
                ? 'Write a consultation for a completed appointment to see it here.'
                : 'Your consultation history will appear here.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((r) => (
              <div key={r.id} className="p-5 sm:p-6 space-y-3">
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 text-sm">
                      {r.patient_name}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {isDoctor ? `Consulted by ${r.doctor_name}` : `With ${r.doctor_name}`}
                      {r.appointment_date && ` · Visit ${r.appointment_date} ${r.appointment_time}`}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="ui-label mb-1">Diagnosis</p>
                    <p className="text-sm text-slate-700">{r.diagnosis || '—'}</p>
                  </div>
                  <div>
                    <p className="ui-label mb-1">Treatment</p>
                    <p className="text-sm text-slate-700">{r.treatment || '—'}</p>
                  </div>
                  {r.prescription && (
                    <div>
                      <p className="ui-label mb-1">Prescription</p>
                      <p className="text-sm text-slate-700">{r.prescription}</p>
                    </div>
                  )}
                  {r.notes && (
                    <div>
                      <p className="ui-label mb-1">Notes</p>
                      <p className="text-sm text-slate-700">{r.notes}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default Consultations;
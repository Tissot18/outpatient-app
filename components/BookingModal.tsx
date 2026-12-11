import React, { useEffect, useState } from 'react';
import { useAuth } from '../services/auth';
import { createAppointment } from '../services/appointments';
import { DoctorRow } from '../services/doctors';
import {
  fetchAvailabilityForDoctor,
  computeSlotsForDate,
  AvailabilityRow,
} from '../services/availability';

interface Props {
  doctor: DoctorRow;
  onClose: () => void;
  onCreated: () => void;
}

export default function BookingModal({ doctor, onClose, onCreated }: Props) {
  const { user } = useAuth();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [availability, setAvailability] = useState<AvailabilityRow[]>([]);
  const [availLoading, setAvailLoading] = useState(true);

  useEffect(() => {
    fetchAvailabilityForDoctor(doctor.id)
      .then(setAvailability)
      .catch(() => {})
      .finally(() => setAvailLoading(false));
  }, [doctor.id]);

  const slots = computeSlotsForDate(date, availability);
  const noAvailabilityForDay = date && !availLoading && slots.length === 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setLoading(true);
    try {
      await createAppointment({
        patient_id: user.id,
        doctor_id: doctor.id,
        specialty: doctor.specialty,
        date,
        time,
        reason,
      });
      onCreated();
    } catch (err: any) {
      setError(err.message ?? 'Booking failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-800">Book appointment</h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {doctor.full_name} · {doctor.specialty}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 shrink-0"
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2 border border-red-100">
              {error}
            </div>
          )}

          <div>
            <label className="ui-label block mb-2">Date</label>
            <input
              type="date"
              required
              value={date}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => {
                setDate(e.target.value);
                setTime('');
              }}
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            />
          </div>

          <div>
            <label className="ui-label block mb-2">Time slot</label>
            {availLoading ? (
              <p className="text-xs text-slate-400">Loading slots…</p>
            ) : !date ? (
              <p className="text-xs text-slate-400">Pick a date first.</p>
            ) : noAvailabilityForDay ? (
              <div className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                This doctor has no availability on this day.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {slots.map(t => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setTime(t)}
                    className={`py-2 rounded-lg border text-xs font-medium transition-all ${
                      time === t
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="ui-label block mb-2">Reason</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe your symptoms or reason for visit"
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm"
            />
          </div>
        </div>

        <div className="px-5 py-4 bg-slate-50 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 ui-btn-ghost"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !date || !time}
            className="flex-1 ui-btn-primary"
          >
            {loading ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </div>
  );
}
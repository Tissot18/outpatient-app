import React, { useEffect, useState } from 'react';
import { useAuth } from '../services/auth';
import Card from './Card';
import {
  fetchAvailabilityForDoctor,
  addAvailability,
  deleteAvailability,
  AvailabilityRow,
  DAY_NAMES,
} from '../services/availability';

const AvailabilityManager: React.FC = () => {
  const { profile } = useAuth();
  const [rows, setRows] = useState<AvailabilityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [day, setDay] = useState(1);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('12:00');
  const [slotMin, setSlotMin] = useState(30);
  const [saving, setSaving] = useState(false);

  const canEdit = profile?.role === 'doctor' || profile?.role === 'admin';

  async function load() {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      setRows(await fetchAvailabilityForDoctor(profile.id));
    } catch (e: any) {
      setError(e.message ?? 'Failed to load availability');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    if (start >= end) {
      setToast('End time must be after start time.');
      setTimeout(() => setToast(null), 3000);
      return;
    }
    setSaving(true);
    try {
      await addAvailability({
        doctor_id: profile.id,
        day_of_week: day,
        start_time: start,
        end_time: end,
        slot_minutes: slotMin,
      });
      setToast('Availability added.');
      setTimeout(() => setToast(null), 3000);
      await load();
    } catch (e: any) {
      setToast(e.message ?? 'Failed to add');
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this availability window?')) return;
    try {
      await deleteAvailability(id);
      await load();
    } catch (e: any) {
      setToast(e.message ?? 'Failed to delete');
      setTimeout(() => setToast(null), 3000);
    }
  }

  if (!canEdit) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center text-slate-500 text-sm">
        Only doctors and admins can manage availability.
      </div>
    );
  }

  const byDay: Record<number, AvailabilityRow[]> = {};
  for (const r of rows) {
    if (!byDay[r.day_of_week]) byDay[r.day_of_week] = [];
    byDay[r.day_of_week].push(r);
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-4 right-4 sm:bottom-8 sm:right-8 px-5 py-3 rounded-2xl shadow-lg text-white text-sm font-semibold bg-indigo-600 z-50">
          {toast}
        </div>
      )}

      <p className="text-slate-500 text-sm sm:text-base">
        Set the weekly hours patients can book.
      </p>

      <Card>
        <p className="ui-label mb-4">Add a window</p>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="ui-label block mb-2">Day</label>
              <select
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
              >
                {DAY_NAMES.map((name, i) => (
                  <option key={i} value={i}>{name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="ui-label block mb-2">Start</label>
              <input
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="ui-label block mb-2">End</label>
              <input
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="ui-label block mb-2">Slot (min)</label>
              <select
                value={slotMin}
                onChange={(e) => setSlotMin(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
              >
                {[15, 20, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="ui-btn-primary w-full sm:w-auto"
          >
            {saving ? 'Saving…' : 'Add window'}
          </button>
        </form>
      </Card>

      <Card padded={false}>
        {loading ? (
          <div className="p-10 text-center text-slate-400 text-sm">Loading…</div>
        ) : error ? (
          <div className="p-10 text-center text-red-500 text-sm">{error}</div>
        ) : rows.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center text-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            </div>
            <p className="text-slate-600 text-sm font-medium">No availability set yet</p>
            <p className="text-slate-400 text-xs max-w-[260px]">
              Add a window above to let patients book.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {DAY_NAMES.map((name, idx) => {
              const list = byDay[idx] || [];
              if (list.length === 0) return null;
              return (
                <div key={idx} className="p-4 sm:p-5">
                  <p className="font-semibold text-slate-700 text-sm mb-2">{name}</p>
                  <div className="flex flex-wrap gap-2">
                    {list.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5"
                      >
                        <span className="text-sm text-slate-700 tabular-nums">
                          {r.start_time} – {r.end_time}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {r.slot_minutes}m
                        </span>
                        <button
                          onClick={() => handleDelete(r.id)}
                          title="Remove"
                          aria-label="Remove"
                          className="text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6L6 18M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};

export default AvailabilityManager;
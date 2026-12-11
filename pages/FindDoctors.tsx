import React, { useEffect, useState } from 'react';
import BookingModal from '../components/BookingModal';
import { fetchDoctors, DoctorRow } from '../services/doctors';
import { useAuth } from '../services/auth';

const FindDoctors: React.FC = () => {
  const { profile } = useAuth();
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [bookingDoctor, setBookingDoctor] = useState<DoctorRow | null>(null);

  useEffect(() => {
    fetchDoctors()
      .then(setDoctors)
      .catch((e) => setError(e.message ?? 'Failed to load doctors'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = doctors.filter(d =>
    d.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.specialty.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const canBook = profile?.role === 'patient';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <p className="text-slate-500 text-sm sm:text-base">
          Browse specialists and book an appointment.
        </p>
        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Search specialty or doctor…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm transition-colors"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </span>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">Loading doctors…</div>
      ) : error ? (
        <div className="py-20 text-center text-red-500 text-sm">{error}</div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map(doc => (
            <div
              key={doc.id}
              className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4"
            >
              <div className="min-w-0 flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-semibold text-lg shrink-0">
                  {doc.full_name.replace(/^Dr\.?\s+/i, '').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 truncate">
                    {doc.full_name}
                  </h3>
                  <p className="text-sm text-indigo-600 font-medium">{doc.specialty}</p>
                  {doc.bio && (
                    <p className="text-slate-500 text-sm mt-2 line-clamp-2">{doc.bio}</p>
                  )}
                  {doc.license_number && (
                    <p className="text-slate-400 text-xs mt-2">
                      License: {doc.license_number}
                    </p>
                  )}
                </div>
              </div>
              {canBook && (
                <button
                  onClick={() => setBookingDoctor(doc)}
                  className="ui-btn-primary text-sm w-full sm:w-auto shrink-0"
                >
                  Book
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center bg-white rounded-2xl border border-dashed border-slate-300">
          <p className="text-slate-400 text-sm">No doctors found.</p>
        </div>
      )}

      {bookingDoctor && (
        <BookingModal
          doctor={bookingDoctor}
          onClose={() => setBookingDoctor(null)}
          onCreated={() => {
            setBookingDoctor(null);
          }}
        />
      )}
    </div>
  );
};

export default FindDoctors;
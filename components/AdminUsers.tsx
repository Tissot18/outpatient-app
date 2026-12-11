import React, { useEffect, useState } from 'react';
import { useAuth } from '../services/auth';
import Card from './Card';
import StatusChip from './StatusChip';
import {
  fetchAllUsers,
  promoteToDoctor,
  demoteToPatient,
  setActive,
  updateDoctorDetails,
  UserRow,
} from '../services/users';

const roleTone = (role: string) =>
  role === 'admin' ? 'indigo' as const :
  role === 'doctor' ? 'info' as const :
  'neutral' as const;

const AdminUsers: React.FC = () => {
  const { profile } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [promoting, setPromoting] = useState<UserRow | null>(null);
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [license, setLicense] = useState('');

  const [editingDoctor, setEditingDoctor] = useState<UserRow | null>(null);
  const [editSpecialty, setEditSpecialty] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editLicense, setEditLicense] = useState('');

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setUsers(await fetchAllUsers());
    } catch (e: any) {
      setError(e.message ?? 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center text-slate-500 text-sm">
        Admin access required.
      </div>
    );
  }

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    return (
      (u.full_name ?? '').toLowerCase().includes(q) ||
      (u.email ?? '').toLowerCase().includes(q) ||
      u.role.includes(q)
    );
  });

  async function handlePromote() {
    if (!promoting || !specialty.trim()) return;
    try {
      await promoteToDoctor({
        userId: promoting.id,
        specialty: specialty.trim(),
        bio: bio.trim() || undefined,
        license_number: license.trim() || undefined,
      });
      showToast(`${promoting.full_name || promoting.email} promoted to doctor.`);
      setPromoting(null);
      setSpecialty(''); setBio(''); setLicense('');
      await load();
    } catch (e: any) {
      showToast(e.message ?? 'Promotion failed', 'error');
    }
  }

  async function handleDemote(user: UserRow) {
    if (!confirm(`Demote ${user.full_name || user.email} back to patient?`)) return;
    try {
      await demoteToPatient(user.id);
      showToast(`${user.full_name || user.email} demoted to patient.`);
      await load();
    } catch (e: any) {
      showToast(e.message ?? 'Demotion failed', 'error');
    }
  }

  async function handleToggleActive(user: UserRow) {
    try {
      await setActive(user.id, !user.active);
      showToast(`${user.full_name || user.email} ${user.active ? 'deactivated' : 'reactivated'}.`);
      await load();
    } catch (e: any) {
      showToast(e.message ?? 'Update failed', 'error');
    }
  }

  async function handleSaveDoctorEdits() {
    if (!editingDoctor) return;
    try {
      await updateDoctorDetails(editingDoctor.id, {
        specialty: editSpecialty.trim() || undefined,
        bio: editBio.trim() || null,
        license_number: editLicense.trim() || null,
      });
      showToast('Doctor details updated.');
      setEditingDoctor(null);
      await load();
    } catch (e: any) {
      showToast(e.message ?? 'Update failed', 'error');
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

      {promoting && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-semibold text-slate-800">Promote to doctor</h3>
              <button onClick={() => setPromoting(null)} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="bg-slate-50 p-3 rounded-xl">
                <p className="ui-label mb-1">User</p>
                <p className="font-semibold text-slate-800 text-sm">{promoting.full_name || 'Unnamed'}</p>
                <p className="text-xs text-slate-500 mt-0.5">{promoting.email}</p>
              </div>
              <div>
                <label className="ui-label block mb-2">Specialty *</label>
                <input value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="e.g. Cardiology" className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />
              </div>
              <div>
                <label className="ui-label block mb-2">Bio</label>
                <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Short professional bio" className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm" />
              </div>
              <div>
                <label className="ui-label block mb-2">License number</label>
                <input value={license} onChange={(e) => setLicense(e.target.value)} placeholder="MDCN-12345" className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />
              </div>
            </div>
            <div className="p-5 bg-slate-50 flex gap-3">
              <button onClick={() => setPromoting(null)} className="flex-1 ui-btn-ghost">Cancel</button>
              <button onClick={handlePromote} disabled={!specialty.trim()} className="flex-1 ui-btn-primary">Promote</button>
            </div>
          </div>
        </div>
      )}

      {editingDoctor && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-semibold text-slate-800">Edit doctor details</h3>
              <button onClick={() => setEditingDoctor(null)} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="ui-label block mb-2">Specialty</label>
                <input value={editSpecialty} onChange={(e) => setEditSpecialty(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />
              </div>
              <div>
                <label className="ui-label block mb-2">Bio</label>
                <textarea rows={3} value={editBio} onChange={(e) => setEditBio(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm" />
              </div>
              <div>
                <label className="ui-label block mb-2">License</label>
                <input value={editLicense} onChange={(e) => setEditLicense(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />
              </div>
            </div>
            <div className="p-5 bg-slate-50 flex gap-3">
              <button onClick={() => setEditingDoctor(null)} className="flex-1 ui-btn-ghost">Cancel</button>
              <button onClick={handleSaveDoctorEdits} className="flex-1 ui-btn-primary">Save</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <p className="text-slate-500 text-sm sm:text-base">
          Promote, edit, or deactivate accounts.
        </p>
        <input
          type="text"
          placeholder="Search name, email, or role…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-72 px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
        />
      </div>

      <Card padded={false}>
        {loading ? (
          <div className="p-10 text-center text-slate-400 text-sm">Loading users…</div>
        ) : error ? (
          <div className="p-10 text-center text-red-500 text-sm">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">No users match.</div>
        ) : (
          <>
            {/* Mobile card list */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((u) => {
                const isSelf = u.id === profile?.id;
                return (
                  <div key={u.id} className={`p-4 space-y-3 ${!u.active ? 'opacity-60' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 text-sm truncate">
                          {u.full_name || 'Unnamed'}
                          {isSelf && <span className="ml-2 text-[10px] font-semibold text-indigo-500 uppercase">you</span>}
                        </p>
                        <p className="text-xs text-slate-400 truncate">{u.email}</p>
                      </div>
                      <StatusChip label={u.role} tone={roleTone(u.role)} />
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusChip label={u.active ? 'Active' : 'Inactive'} tone={u.active ? 'success' : 'danger'} />
                      <span className="text-[11px] text-slate-400">
                        Joined {new Date(u.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {u.role === 'patient' && (
                        <button
                          onClick={() => { setPromoting(u); setSpecialty(''); setBio(''); setLicense(''); }}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100"
                        >
                          Promote
                        </button>
                      )}
                      {u.role === 'doctor' && (
                        <>
                          <button
                            onClick={() => { setEditingDoctor(u); setEditSpecialty(''); setEditBio(''); setEditLicense(''); }}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 border border-slate-200"
                          >
                            Edit
                          </button>
                          {!isSelf && (
                            <button
                              onClick={() => handleDemote(u)}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-50 text-amber-700 border border-amber-100"
                            >
                              Demote
                            </button>
                          )}
                        </>
                      )}
                      {!isSelf && (
                        <button
                          onClick={() => handleToggleActive(u)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                            u.active
                              ? 'bg-red-50 text-red-700 border-red-100'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          }`}
                        >
                          {u.active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-400 text-[11px] uppercase tracking-wider">
                    <th className="px-6 py-3 font-semibold">User</th>
                    <th className="px-6 py-3 font-semibold">Role</th>
                    <th className="px-6 py-3 font-semibold">Joined</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((u) => {
                    const isSelf = u.id === profile?.id;
                    return (
                      <tr key={u.id} className={`hover:bg-slate-50/50 ${!u.active ? 'opacity-60' : ''}`}>
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-800 text-sm">
                            {u.full_name || 'Unnamed'}
                            {isSelf && <span className="ml-2 text-[10px] font-semibold text-indigo-500 uppercase">you</span>}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">{u.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <StatusChip label={u.role} tone={roleTone(u.role)} />
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <StatusChip label={u.active ? 'Active' : 'Inactive'} tone={u.active ? 'success' : 'danger'} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-1.5 flex-wrap">
                            {u.role === 'patient' && (
                              <button
                                onClick={() => { setPromoting(u); setSpecialty(''); setBio(''); setLicense(''); }}
                                title="Promote to doctor"
                                aria-label="Promote to doctor"
                                className="p-2 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M12 5v14M5 12h14" />
                                </svg>
                              </button>
                            )}
                            {u.role === 'doctor' && (
                              <>
                                <button
                                  onClick={() => { setEditingDoctor(u); setEditSpecialty(''); setEditBio(''); setEditLicense(''); }}
                                  title="Edit doctor details"
                                  aria-label="Edit doctor details"
                                  className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 20h9" />
                                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                  </svg>
                                </button>
                                {!isSelf && (
                                  <button
                                    onClick={() => handleDemote(u)}
                                    title="Demote to patient"
                                    aria-label="Demote to patient"
                                    className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M12 19V5M5 12l7 7 7-7" />
                                    </svg>
                                  </button>
                                )}
                              </>
                            )}
                            {!isSelf && (
                              <button
                                onClick={() => handleToggleActive(u)}
                                title={u.active ? 'Deactivate account' : 'Reactivate account'}
                                aria-label={u.active ? 'Deactivate account' : 'Reactivate account'}
                                className={`p-2 rounded-lg transition-colors ${
                                  u.active
                                    ? 'bg-red-50 text-red-600 hover:bg-red-100'
                                    : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                                }`}
                              >
                                {u.active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M4.93 4.93l14.14 14.14" />
                                  </svg>
                                ) : (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                    <polyline points="22 4 12 14.01 9 11.01" />
                                  </svg>
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default AdminUsers;
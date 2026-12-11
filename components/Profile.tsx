import React, { useEffect, useState } from 'react';
import { useAuth } from '../services/auth';
import Card from './Card';
import StatusChip from './StatusChip';
import { updateProfile } from '../services/profile';

const ProfilePage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '');
      setPhone(profile.phone ?? '');
      setDob(profile.date_of_birth ?? '');
      setAddress(profile.address ?? '');
    }
  }, [profile]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await updateProfile(profile.id, {
        full_name: fullName.trim() || undefined,
        phone: phone.trim() || null,
        date_of_birth: dob || null,
        address: address.trim() || null,
      });
      await refreshProfile();
      showToast('Profile updated.');
    } catch (err: any) {
      showToast(err.message ?? 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (!profile) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      {toast && (
        <div
          className={`fixed bottom-4 right-4 sm:bottom-8 sm:right-8 px-5 py-3 rounded-2xl shadow-lg text-white text-sm font-semibold z-50 ${
            toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <Card>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xl font-semibold">
            {(profile.full_name || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-800 leading-tight">
              {profile.full_name || 'Unnamed user'}
            </p>
            <p className="text-sm text-slate-500 truncate">{profile.email}</p>
            <div className="mt-1.5">
              <StatusChip label={profile.role} tone="indigo" />
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="ui-label block mb-2">Full name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="ui-label block mb-2">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 ..."
                className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="ui-label block mb-2">Date of birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label className="ui-label block mb-2">Address</label>
            <textarea
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, city, state, PIN"
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setFullName(profile.full_name ?? '');
                setPhone(profile.phone ?? '');
                setDob(profile.date_of_birth ?? '');
                setAddress(profile.address ?? '');
              }}
              className="ui-btn-ghost"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={saving}
              className="ui-btn-primary"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </Card>

      <Card>
        <p className="ui-label mb-3">Account</p>
        <div className="space-y-1">
          <p className="text-sm text-slate-600">
            Email <span className="text-slate-800 font-medium ml-2">{profile.email}</span>
          </p>
          <p className="text-sm text-slate-600">
            Role <span className="text-slate-800 font-medium ml-2 capitalize">{profile.role}</span>
          </p>
        </div>
        <p className="text-xs text-slate-400 mt-4">
          Email and role changes require an administrator.
        </p>
      </Card>
    </div>
  );
};

export default ProfilePage;
import React, { useEffect, useState } from 'react';
import { getTeacher } from '../services/teacherService';
import TeacherLeave from './TeacherLeave';

export default function TeacherMyProfile({ sessionData = null }) {
  const user = (sessionData && sessionData.user) || {};
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getTeacher('me')
      .then((res) => {
        if (!cancelled) {
          setProfile((res && res.data) || null);
        }
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile &amp; Leave</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          View your profile details and apply for leave.
        </p>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        {loading ? (
          <p className="text-sm text-slate-500">Loading profile...</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Name</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {(profile && profile.name) || user.name || '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Mobile</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {(profile && profile.mobile) || user.mobile || '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Subjects</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {profile && Array.isArray(profile.subjects) && profile.subjects.length > 0
                  ? profile.subjects.join(', ')
                  : '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <p className="font-semibold text-emerald-700 mt-0.5">
                {(profile && profile.status) || 'Active'}
              </p>
            </div>
          </div>
        )}
      </section>

      {!loading ? <TeacherLeave selfTeacher={profile} isSelfMode /> : null}
    </div>
  );
}

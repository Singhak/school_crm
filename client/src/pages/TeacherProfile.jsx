import React, { useCallback, useEffect, useState } from 'react';
import { CalendarIcon, RefreshIcon, UsersIcon } from '../components/Icons';
import { getTeacher, updateTeacher } from '../services/teacherService';
import { MESSAGES } from '../constants/messages';

const DEFAULT_SUBJECTS = [
  'Maths',
  'Hindi',
  'English',
  'Science',
  'Social Science',
  'Computer',
  'Sanskrit',
  'Physics',
  'Chemistry',
  'Biology',
];

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toISOString().slice(0, 10);
}

export default function TeacherProfile({ teacherId, onBack }) {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: '',
    subjects: [],
    qualification: '',
    joiningDate: '',
    salary: '',
  });
  const [customSubject, setCustomSubject] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [actionError, setActionError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const loadTeacher = useCallback(async () => {
    if (!teacherId) return;
    setLoading(true);
    setError('');
    try {
      const res = await getTeacher(teacherId);
      const data = res && res.data ? res.data : null;
      setTeacher(data);
      if (data) {
        setForm({
          name: data.name || '',
          subjects: Array.isArray(data.subjects) ? data.subjects : [],
          qualification: data.qualification || '',
          joiningDate: data.joiningDate ? formatDate(data.joiningDate) : '',
          salary: data.salary !== null && data.salary !== undefined ? String(data.salary) : '',
        });
      }
    } catch (err) {
      setError(err.message || 'Teacher profile lane me error aaya');
      setTeacher(null);
    } finally {
      setLoading(false);
    }
  }, [teacherId]);

  useEffect(() => {
    loadTeacher();
  }, [loadTeacher]);

  function toggleSubject(subject) {
    setForm((prev) => {
      const exists = prev.subjects.includes(subject);
      return {
        ...prev,
        subjects: exists
          ? prev.subjects.filter((s) => s !== subject)
          : [...prev.subjects, subject],
      };
    });
  }

  function handleAddCustomSubject() {
    const trimmed = customSubject.trim();
    if (!trimmed) return;
    if (!form.subjects.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        subjects: [...prev.subjects, trimmed],
      }));
    }
    setCustomSubject('');
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setActionError('');
    setSuccessMsg('');
    const errs = {};
    if (!form.name.trim()) {
      errs.name = MESSAGES.TEACHER_NAME_REQUIRED;
    }
    if (form.salary !== '' && (!Number.isFinite(Number(form.salary)) || Number(form.salary) < 0)) {
      errs.salary = 'Salary must be a valid number.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const res = await updateTeacher(teacherId, {
        name: form.name.trim(),
        subjects: form.subjects,
        qualification: form.qualification.trim(),
        joiningDate: form.joiningDate || null,
        salary: form.salary === '' ? null : Number(form.salary),
      });
      setTeacher(res.data);
      setEditing(false);
      setSuccessMsg('Teacher profile updated successfully.');
    } catch (err) {
      setActionError(err.message || MESSAGES.UPDATE_FAILED);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus() {
    if (!teacher) return;
    setActionError('');
    setSuccessMsg('');
    const currentStatus = String(teacher.status || 'Active');
    const nextStatus = currentStatus === 'Active' ? 'Inactive' : 'Active';
    setSaving(true);
    try {
      const res = await updateTeacher(teacherId, { status: nextStatus });
      setTeacher(res.data);
      setSuccessMsg(`Teacher status updated to ${nextStatus}.`);
    } catch (err) {
      setActionError(err.message || MESSAGES.UPDATE_FAILED);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
        Loading teacher profile...
      </div>
    );
  }

  if (error || !teacher) {
    return (
      <div
        className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        role="alert"
      >
        <div>
          <p className="text-sm font-semibold text-red-700">
            {error || 'Teacher not found.'}
          </p>
          <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onBack}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            onClick={loadTeacher}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const isActive = String(teacher.status || 'Active').toLowerCase() === 'active';
  const subjectOptions = Array.from(
    new Set([...DEFAULT_SUBJECTS, ...(Array.isArray(form.subjects) ? form.subjects : [])])
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
        >
          ← Back to Teacher List
        </button>

        <div className="flex flex-wrap gap-2">
          {!editing ? (
            <button
              type="button"
              onClick={() => {
                setActionError('');
                setSuccessMsg('');
                setEditing(true);
              }}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              Edit Profile
            </button>
          ) : null}

          <button
            type="button"
            disabled={saving}
            onClick={handleToggleStatus}
            className={`h-[44px] px-5 rounded-[10px] border text-sm font-semibold cursor-pointer disabled:opacity-50 transition-colors ${
              isActive
                ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                : 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
            }`}
          >
            {isActive ? 'Mark Inactive' : 'Mark Active'}
          </button>
        </div>
      </div>

      {successMsg ? (
        <div
          className="bg-green-50 border border-green-200 rounded-2xl p-4 text-sm font-semibold text-green-700"
          role="status"
        >
          {successMsg}
        </div>
      ) : null}

      {actionError ? (
        <div
          className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm font-semibold text-red-700"
          role="alert"
        >
          {actionError}
        </div>
      ) : null}

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
              <UsersIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{teacher.name}</h2>
              <p className="text-sm text-slate-500">Mobile: {teacher.mobile}</p>
            </div>
          </div>

          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
              isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}
          >
            {isActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        {!editing ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
            <div>
              <p className="text-slate-500 font-medium">Name</p>
              <p className="text-slate-900 font-semibold mt-0.5">{teacher.name}</p>
            </div>
            <div>
              <p className="text-slate-500 font-medium">Mobile</p>
              <p className="text-slate-900 font-semibold mt-0.5">{teacher.mobile}</p>
            </div>
            <div>
              <p className="text-slate-500 font-medium">Qualification</p>
              <p className="text-slate-900 font-semibold mt-0.5">
                {teacher.qualification || '-'}
              </p>
            </div>
            <div>
              <p className="text-slate-500 font-medium">Joining Date</p>
              <p className="text-slate-900 font-semibold mt-0.5">
                {formatDate(teacher.joiningDate)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 font-medium">Salary</p>
              <p className="text-slate-900 font-semibold mt-0.5">
                {teacher.salary !== null && teacher.salary !== undefined
                  ? `₹${teacher.salary}`
                  : '-'}
              </p>
            </div>
            <div>
              <p className="text-slate-500 font-medium">Status</p>
              <p className="text-slate-900 font-semibold mt-0.5">
                {isActive ? 'Active' : 'Inactive'}
              </p>
            </div>
            <div className="md:col-span-2">
              <p className="text-slate-500 font-medium mb-1.5">Subjects</p>
              <div className="flex flex-wrap gap-2">
                {Array.isArray(teacher.subjects) && teacher.subjects.length > 0 ? (
                  teacher.subjects.map((subj) => (
                    <span
                      key={subj}
                      className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800"
                    >
                      {subj}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-400">{MESSAGES.TEACHER_NO_SUBJECT}</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveEdit} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="edit-teacher-name" className={LABEL_CLASS}>
                  Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="edit-teacher-name"
                  type="text"
                  className={INPUT_CLASS}
                  value={form.name}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, name: e.target.value }));
                    setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }}
                />
                {fieldErrors.name ? (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="edit-teacher-mobile" className={LABEL_CLASS}>
                  Mobile (Disabled)
                </label>
                <input
                  id="edit-teacher-mobile"
                  type="text"
                  value={teacher.mobile}
                  disabled
                  readOnly
                  className="w-full h-[44px] rounded-[10px] border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500 cursor-not-allowed"
                />
                <p className="text-xs text-slate-500 mt-1">Mobile number cannot be changed.</p>
              </div>

              <div>
                <label htmlFor="edit-teacher-qualification" className={LABEL_CLASS}>
                  Qualification
                </label>
                <input
                  id="edit-teacher-qualification"
                  type="text"
                  className={INPUT_CLASS}
                  value={form.qualification}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, qualification: e.target.value }))
                  }
                />
              </div>

              <div>
                <label htmlFor="edit-teacher-joining" className={LABEL_CLASS}>
                  Joining Date
                </label>
                <div className="relative">
                  <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="edit-teacher-joining"
                    type="date"
                    className="w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
                    value={form.joiningDate}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, joiningDate: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-teacher-salary" className={LABEL_CLASS}>
                  Salary (Optional)
                </label>
                <input
                  id="edit-teacher-salary"
                  type="number"
                  min="0"
                  className={INPUT_CLASS}
                  value={form.salary}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, salary: e.target.value }));
                    setFieldErrors((prev) => ({ ...prev, salary: '' }));
                  }}
                />
                {fieldErrors.salary ? (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.salary}</p>
                ) : null}
              </div>
            </div>

            <div>
              <span className={LABEL_CLASS}>Subjects (Multi-select)</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {subjectOptions.map((subj) => {
                  const selected = form.subjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleSubject(subj)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 mt-3 max-w-sm">
                <input
                  type="text"
                  className={INPUT_CLASS}
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Add new subject"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSubject}
                  className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer shrink-0"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setFieldErrors({});
                }}
                className="w-full sm:w-auto h-[44px] px-5 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ReportCard from '../components/ReportCard';
import TeacherCard from '../components/TeacherCard';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  FilterIcon,
  LayersIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import { createTeacher, getTeachers } from '../services/teacherService';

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

const INPUT_WITH_ICON_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

const INITIAL_FORM = {
  name: '',
  mobile: '',
  subjects: [],
  qualification: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  salary: '',
};

export default function TeacherList({ onSelectTeacher }) {
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [customSubject, setCustomSubject] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTeachers({
        search,
        subject: subjectFilter,
        status: statusFilter,
      });
      setTeachers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Teacher list lane me error aaya');
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, statusFilter]);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  const stats = useMemo(() => {
    const total = teachers.length;
    const active = teachers.filter(
      (t) => String(t.status || 'Active').toLowerCase() === 'active'
    ).length;
    const inactive = total - active;
    const subjectSet = new Set();
    teachers.forEach((t) => {
      if (Array.isArray(t.subjects)) {
        t.subjects.forEach((s) => {
          if (s && s.trim()) subjectSet.add(s.trim());
        });
      }
    });
    return {
      total,
      active,
      inactive,
      subjectsCount: subjectSet.size,
    };
  }, [teachers]);

  const subjectOptions = useMemo(() => {
    const set = new Set(DEFAULT_SUBJECTS);
    teachers.forEach((t) => {
      if (Array.isArray(t.subjects)) {
        t.subjects.forEach((s) => {
          if (s && s.trim()) set.add(s.trim());
        });
      }
    });
    return Array.from(set);
  }, [teachers]);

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

  function validateForm() {
    const errs = {};
    if (!form.name.trim()) {
      errs.name = 'Teacher Naam chahiye';
    }
    const cleanMobile = form.mobile.trim();
    if (!cleanMobile || !/^\d{10}$/.test(cleanMobile)) {
      errs.mobile = 'Mobile 10 digit ka hona chahiye';
    }
    if (form.salary !== '' && (!Number.isFinite(Number(form.salary)) || Number(form.salary) < 0)) {
      errs.salary = 'Salary valid number honi chahiye';
    }
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');
    const errs = validateForm();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        mobile: form.mobile.trim(),
        subjects: form.subjects,
        qualification: form.qualification.trim(),
        joiningDate: form.joiningDate || undefined,
        salary: form.salary === '' ? null : Number(form.salary),
      };
      await createTeacher(payload);
      setForm(INITIAL_FORM);
      setFieldErrors({});
      setShowAddForm(false);
      setSuccessMsg('Teacher Save ho gaya');
      await loadTeachers();
    } catch (err) {
      const msg = err.message || 'Teacher save karne me error aaya';
      if (msg.toLowerCase().includes('mobile')) {
        setFieldErrors((prev) => ({ ...prev, mobile: msg }));
      } else {
        setFormError(msg);
      }
    } finally {
      setSaving(false);
    }
  }

  const hasFilters = Boolean(search || subjectFilter || statusFilter);

  return (
    <div className="space-y-5">
      {/* 4 Stats Cards */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        aria-label="Teacher Stats"
      >
        <ReportCard label="Total Teachers" value={stats.total} Icon={UsersIcon} />
        <ReportCard label="Active" value={stats.active} Icon={CheckCircleIcon} />
        <ReportCard label="Inactive" value={stats.inactive} Icon={AlertCircleIcon} />
        <ReportCard label="Subjects Count" value={stats.subjectsCount} Icon={LayersIcon} />
      </section>

      {successMsg ? (
        <div
          className="bg-green-50 border border-green-200 rounded-2xl p-4 text-sm font-semibold text-green-700"
          role="status"
        >
          {successMsg}
        </div>
      ) : null}

      {/* Search & Filter Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label htmlFor="teacher-search" className={LABEL_CLASS}>
              Search Teacher
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="teacher-search"
                type="text"
                className={INPUT_WITH_ICON_CLASS}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Naam ya Mobile likho"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="teacher-subject-filter" className={LABEL_CLASS}>
              Subject Filter
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="teacher-subject-filter"
                className={INPUT_WITH_ICON_CLASS}
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
              >
                <option value="">All Subjects</option>
                {subjectOptions.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="teacher-status-filter" className={LABEL_CLASS}>
              Status
            </label>
            <select
              id="teacher-status-filter"
              className={INPUT_CLASS}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="md:col-span-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setFieldErrors({});
                setShowAddForm((prev) => !prev);
              }}
              className="w-full h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <PlusIcon className="w-4 h-4" />
              <span>{showAddForm ? 'Close' : 'Add Teacher'}</span>
            </button>
          </div>
        </div>

        {hasFilters ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSubjectFilter('');
                setStatusFilter('');
              }}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : null}
      </div>

      {/* Add Teacher Form */}
      {showAddForm ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5"
          noValidate
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-lg font-semibold text-slate-900">Naya Teacher Add Karo</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-sm font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {formError ? (
            <div
              className="bg-red-50 border border-red-200 rounded-[10px] p-3 text-sm font-medium text-red-700"
              role="alert"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="teacher-name" className={LABEL_CLASS}>
                Naam <span className="text-red-600">*</span>
              </label>
              <input
                id="teacher-name"
                type="text"
                className={INPUT_CLASS}
                value={form.name}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, name: e.target.value }));
                  setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
                placeholder="Teacher ka naam likho"
              />
              {fieldErrors.name ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="teacher-mobile" className={LABEL_CLASS}>
                Mobile (10 Digit) <span className="text-red-600">*</span>
              </label>
              <input
                id="teacher-mobile"
                type="tel"
                maxLength={10}
                className={INPUT_CLASS}
                value={form.mobile}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, mobile: e.target.value }));
                  setFieldErrors((prev) => ({ ...prev, mobile: '' }));
                }}
                placeholder="9876543210"
              />
              {fieldErrors.mobile ? (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.mobile}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="teacher-qualification" className={LABEL_CLASS}>
                Qualification
              </label>
              <input
                id="teacher-qualification"
                type="text"
                className={INPUT_CLASS}
                value={form.qualification}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, qualification: e.target.value }))
                }
                placeholder="B.Ed, M.A, M.Sc"
              />
            </div>

            <div>
              <label htmlFor="teacher-joining-date" className={LABEL_CLASS}>
                Joining Date
              </label>
              <div className="relative">
                <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="teacher-joining-date"
                  type="date"
                  className={INPUT_WITH_ICON_CLASS}
                  value={form.joiningDate}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, joiningDate: e.target.value }))
                  }
                />
              </div>
            </div>

            <div>
              <label htmlFor="teacher-salary" className={LABEL_CLASS}>
                Salary (Optional)
              </label>
              <input
                id="teacher-salary"
                type="number"
                min="0"
                className={INPUT_CLASS}
                value={form.salary}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, salary: e.target.value }));
                  setFieldErrors((prev) => ({ ...prev, salary: '' }));
                }}
                placeholder="Optional monthly salary"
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
                placeholder="Naya subject add karo"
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
              onClick={() => setShowAddForm(false)}
              className="w-full sm:w-auto h-[44px] px-5 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              {saving ? 'Saving...' : 'Save Teacher'}
            </button>
          </div>
        </form>
      ) : null}

      {/* Error State */}
      {error ? (
        <div
          className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          role="alert"
        >
          <div>
            <p className="text-sm font-semibold text-red-700">{error}</p>
            <p className="text-xs text-red-600 mt-0.5">Server chal raha hai? Check karo</p>
          </div>
          <button
            type="button"
            onClick={loadTeachers}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* List / Loading / Empty State */}
      {loading ? (
        <p className="text-center text-slate-500 py-8 text-sm">Loading teachers...</p>
      ) : teachers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-12 px-4 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Koi Teacher nahi hai</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {hasFilters
              ? 'Search ya filter badlo, ya reset karo.'
              : 'School me naya teacher register karne ke liye Add Teacher button dabao.'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (hasFilters) {
                setSearch('');
                setSubjectFilter('');
                setStatusFilter('');
              } else {
                setShowAddForm(true);
              }
            }}
            className="mt-4 w-full md:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {hasFilters ? (
              <span>Reset Filters</span>
            ) : (
              <>
                <PlusIcon className="w-4 h-4" />
                <span>Add Teacher</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <section
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          aria-label="Teacher Cards"
        >
          {teachers.map((teacher) => (
            <TeacherCard
              key={teacher._id || teacher.id}
              teacher={teacher}
              onSelect={onSelectTeacher}
            />
          ))}
        </section>
      )}
    </div>
  );
}

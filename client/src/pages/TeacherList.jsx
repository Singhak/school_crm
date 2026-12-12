import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ReportCard from '../components/ReportCard';
import TeacherCard from '../components/TeacherCard';
import Pagination from '../components/Pagination';
import Toast from '../components/Toast';
import ViewModeToggle from '../components/ViewModeToggle';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  FilterIcon,
  LayersIcon,
  PlusIcon,
  SearchIcon,
  UsersIcon,
  XCircleIcon,
} from '../components/Icons';
import { SERVER_ERROR_MSG } from '../services/api';
import { MESSAGES } from '../constants/messages';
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
  const [serverStats, setServerStats] = useState(null);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [toastOpen, setToastOpen] = useState(false);
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('teacherViewMode') === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  function handleViewModeChange(mode) {
    setViewMode(mode);
    try {
      localStorage.setItem('teacherViewMode', mode);
    } catch {
      // ignore storage errors
    }
  }

  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [customSubject, setCustomSubject] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [search, subjectFilter, statusFilter]);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setToastOpen(false);
    try {
      const res = await getTeachers({
        search,
        subject: subjectFilter,
        status: statusFilter,
        page,
        limit,
      });
      setTeachers(Array.isArray(res.data) ? res.data : []);
      if (res && res.stats) {
        setServerStats(res.stats);
      }
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      if (err && (err.isAuthError || err.status === 401)) {
        return;
      }
      setTeachers([]);
      setServerStats(null);
      setPagination({ total: 0, totalPages: 0 });
      setToastOpen(true);
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, statusFilter, page, limit]);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  const stats = useMemo(() => {
    if (serverStats) return serverStats;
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
  }, [serverStats, teachers]);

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
      errs.name = MESSAGES.TEACHER_NAME_REQUIRED;
    }
    const cleanMobile = form.mobile.trim();
    if (!cleanMobile || !/^\d{10}$/.test(cleanMobile)) {
      errs.mobile = MESSAGES.MOBILE_INVALID;
    }
    if (form.salary !== '' && (!Number.isFinite(Number(form.salary)) || Number(form.salary) < 0)) {
      errs.salary = 'Salary must be a valid number.';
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
      setSuccessMsg(MESSAGES.TEACHER_SAVED);
      await loadTeachers();
    } catch (err) {
      const msg = err.message || MESSAGES.SAVE_FAILED;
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
                placeholder="Search by name or mobile..."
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-500">
            Showing <strong className="font-semibold text-slate-700">{teachers.length}</strong>{' '}
            {teachers.length === 1 ? 'teacher' : 'teachers'}
          </p>

          <div className="flex items-center gap-3">
            {hasFilters ? (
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
            ) : null}
            <ViewModeToggle value={viewMode} onChange={handleViewModeChange} />
          </div>
        </div>
      </div>

      {/* Add Teacher Pop-up Modal */}
      {showAddForm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-teacher-modal-title"
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            noValidate
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 id="add-teacher-modal-title" className="text-lg font-bold text-slate-900">
                {MESSAGES.TEACHER_ADD_BUTTON}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <XCircleIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">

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
                Name <span className="text-red-600">*</span>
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
                placeholder="Enter teacher name"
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

            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row justify-end gap-3 shrink-0">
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
        </div>
      ) : null}

      {/* List / Loading / Empty State */}
      {loading ? (
        <div
          className={
            viewMode === 'list'
              ? 'space-y-3'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'
          }
        >
          {[1, 2, 3].map((card) => (
            <div
              key={card}
              className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-5 space-y-3 animate-pulse"
            >
              <div className="h-4 w-32 rounded bg-[var(--bg-surface)]" />
              <div className="h-3 w-24 rounded bg-[var(--bg-surface)]" />
              <div className="h-9 rounded-[10px] bg-[var(--bg-surface)]" />
            </div>
          ))}
        </div>
      ) : teachers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-12 px-4 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">{MESSAGES.TEACHER_EMPTY_TITLE}</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {hasFilters
              ? 'Try changing or resetting your search or filters.'
              : 'Click Add Teacher to register a new teacher.'}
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
          className={
            viewMode === 'list'
              ? 'space-y-3'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'
          }
          aria-label="Teacher Cards"
        >
          {teachers.map((teacher) => (
            <TeacherCard
              key={teacher._id || teacher.id}
              teacher={teacher}
              onSelect={onSelectTeacher}
              viewMode={viewMode}
            />
          ))}
        </section>
      )}
      {!loading && teachers.length > 0 ? (
        <Pagination
          page={page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
          itemLabel="teachers"
        />
      ) : null}
      <Toast
        open={toastOpen}
        title={SERVER_ERROR_MSG}
        subtitle={MESSAGES.SERVER_RETRY_SUBTITLE}
        onRetry={loadTeachers}
        onClose={() => setToastOpen(false)}
      />
    </div>
  );
}

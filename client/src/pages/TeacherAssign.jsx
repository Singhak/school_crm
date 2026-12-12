import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ReportCard from '../components/ReportCard';
import TimetableCard from '../components/TimetableCard';
import Pagination from '../components/Pagination';
import Toast from '../components/Toast';
import { MESSAGES } from '../constants/messages';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  FilterIcon,
  LayersIcon,
  PlusIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import {
  assignTeacher,
  deleteAssign,
  getAssigns,
  getTeachers,
} from '../services/teacherService';

const CLASS_OPTIONS = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
];

const SUBJECT_OPTIONS = [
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

const DAY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PERIOD_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8];

const PERIOD_DEFAULT_TIMES = {
  1: { startTime: '08:00', endTime: '08:45' },
  2: { startTime: '08:45', endTime: '09:30' },
  3: { startTime: '09:30', endTime: '10:15' },
  4: { startTime: '10:30', endTime: '11:15' },
  5: { startTime: '11:15', endTime: '12:00' },
  6: { startTime: '12:00', endTime: '12:45' },
  7: { startTime: '13:15', endTime: '14:00' },
  8: { startTime: '14:00', endTime: '14:45' },
};

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const INPUT_WITH_ICON_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];

const INITIAL_FORM = {
  teacherId: '',
  className: '',
  section: '',
  subject: '',
  day: 'Monday',
  period: 1,
  startTime: '08:00',
  endTime: '08:45',
};

export default function TeacherAssign({ onOpenTimetable }) {
  const [teachers, setTeachers] = useState([]);
  const [assigns, setAssigns] = useState([]);
  const [filterTeacherId, setFilterTeacherId] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [viewMode, setViewMode] = useState('teacher');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  const [loading, setLoading] = useState(true);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastTitle, setToastTitle] = useState(MESSAGES.SERVER_UNREACHABLE);

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  useEffect(() => {
    setPage(1);
  }, [filterTeacherId, filterClass]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setToastOpen(false);
    try {
      const [teacherRes, assignRes] = await Promise.all([
        getTeachers(),
        getAssigns({
          teacherId: filterTeacherId,
          className: filterClass,
          page,
          limit,
        }),
      ]);
      setTeachers(Array.isArray(teacherRes.data) ? teacherRes.data : []);
      setAssigns(Array.isArray(assignRes.data) ? assignRes.data : []);
      if (assignRes && assignRes.pagination) {
        setPagination(assignRes.pagination);
      }
    } catch (err) {
      if (err && err.status === 401) return;
      const safeMessage =
        err && err.status && err.status < 500 && err.message
          ? err.message
          : MESSAGES.SERVER_UNREACHABLE;
      setToastTitle(safeMessage);
      setToastOpen(true);
      setAssigns([]);
    } finally {
      setLoading(false);
    }
  }, [filterTeacherId, filterClass]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const teacherSet = new Set();
    const classSet = new Set();
    const subjectSet = new Set();

    assigns.forEach((item) => {
      if (item.teacherId) teacherSet.add(String(item.teacherId));
      if (item.className) classSet.add(item.className);
      if (item.subject) subjectSet.add(item.subject);
    });

    return {
      totalAssign: assigns.length,
      totalTeachers: teachers.length || teacherSet.size,
      totalClasses: classSet.size,
      totalSubjects: subjectSet.size,
    };
  }, [assigns, teachers]);

  const availableSubjects = useMemo(() => {
    const set = new Set(SUBJECT_OPTIONS);
    teachers.forEach((t) => {
      if (Array.isArray(t.subjects)) {
        t.subjects.forEach((s) => {
          if (s && s.trim()) set.add(s.trim());
        });
      }
    });
    return Array.from(set);
  }, [teachers]);

  const groupedAssigns = useMemo(() => {
    const groups = new Map();
    assigns.forEach((item) => {
      const key =
        viewMode === 'class'
          ? item.className || 'Other Class'
          : item.teacherName || 'Teacher';
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(item);
    });
    return Array.from(groups.entries());
  }, [assigns, viewMode]);

  function handlePeriodChange(periodVal) {
    const num = Number(periodVal);
    const times = PERIOD_DEFAULT_TIMES[num] || { startTime: '', endTime: '' };
    setForm((prev) => ({
      ...prev,
      period: num,
      startTime: times.startTime,
      endTime: times.endTime,
    }));
    setFieldErrors((prev) => ({ ...prev, period: '' }));
  }

  function validateForm() {
    const errs = {};
    if (!form.teacherId) errs.teacherId = 'Please select a teacher.';
    if (!form.className) errs.className = MESSAGES.ATTENDANCE_CLASS_REQUIRED;
    if (!form.subject) errs.subject = 'Please select a subject.';
    if (!form.day) errs.day = 'Please select a day.';
    if (!form.period || form.period < 1 || form.period > 8) {
      errs.period = 'Period must be between 1 and 8.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');

    if (!validateForm()) return;

    setSaving(true);
    try {
      const effectiveClassName = form.section
        ? `${form.className}-${form.section}`
        : form.className;
      const res = await assignTeacher({
        teacherId: form.teacherId,
        className: effectiveClassName,
        subject: form.subject,
        day: form.day,
        period: Number(form.period),
        startTime: form.startTime,
        endTime: form.endTime,
      });
      setSuccessMsg(res.message || 'Teacher assigned successfully.');
      await loadData();
    } catch (err) {
      setFormError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(assign) {
    const id = assign._id || assign.id;
    if (!id) return;
    setDeletingId(id);
    setFormError('');
    setSuccessMsg('');
    try {
      const res = await deleteAssign(id);
      setSuccessMsg(res.message || 'Assignment removed successfully.');
      await loadData();
    } catch (err) {
      setFormError(err.message || MESSAGES.DELETE_FAILED);
    } finally {
      setDeletingId('');
    }
  }

  function handleResetFilters() {
    setFilterTeacherId('');
    setFilterClass('');
  }

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <ReportCard
          label="Total Assign"
          value={stats.totalAssign}
          Icon={LayersIcon}
        />
        <ReportCard
          label="Total Teachers"
          value={stats.totalTeachers}
          Icon={UsersIcon}
        />
        <ReportCard
          label="Total Classes"
          value={stats.totalClasses}
          Icon={CalendarIcon}
        />
        <ReportCard
          label="Total Subjects"
          value={stats.totalSubjects}
          Icon={ClockIcon}
        />
      </div>

      {/* Assign Form Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Assign Class & Subject
            </h2>
            <p className="text-sm text-slate-500">
              Assign class, subject, day, and period to a teacher.
            </p>
          </div>
          {onOpenTimetable ? (
            <button
              type="button"
              onClick={onOpenTimetable}
              className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-blue-700 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CalendarIcon className="w-[18px] h-[18px]" />
              <span>View Timetable</span>
            </button>
          ) : null}
        </div>

        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 flex items-center gap-2"
          >
            <AlertCircleIcon className="w-[18px] h-[18px] shrink-0" />
            <span>{formError}</span>
          </div>
        ) : null}

        {successMsg ? (
          <div
            role="status"
            className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-600 flex items-center gap-2"
          >
            <CheckCircleIcon className="w-[18px] h-[18px] shrink-0" />
            <span>{successMsg}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Teacher Select */}
            <div>
              <label htmlFor="assign-teacher" className={LABEL_CLASS}>
                Teacher <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="assign-teacher"
                  value={form.teacherId}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, teacherId: e.target.value }));
                    setFieldErrors((prev) => ({ ...prev, teacherId: '' }));
                  }}
                  className={INPUT_WITH_ICON_CLASS}
                >
                  <option value="">Select Teacher</option>
                  {teachers.map((t) => (
                    <option key={t._id || t.id} value={t._id || t.id}>
                      {t.name} ({t.status || 'Active'})
                    </option>
                  ))}
                </select>
              </div>
              {fieldErrors.teacherId ? (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.teacherId}</p>
              ) : null}
            </div>

            {/* Class Select */}
            {/* Class Select + Optional Section */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="assign-class" className={LABEL_CLASS}>
                  Class <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <LayersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="assign-class"
                    value={form.className}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, className: e.target.value }));
                      setFieldErrors((prev) => ({ ...prev, className: '' }));
                    }}
                    className={INPUT_WITH_ICON_CLASS}
                  >
                    <option value="">Select Class</option>
                    {CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
                {fieldErrors.className ? (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.className}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="assign-section" className={LABEL_CLASS}>
                  Section <span className="text-xs font-normal text-slate-400">(Optional)</span>
                </label>
                <select
                  id="assign-section"
                  value={form.section}
                  onChange={(e) => setForm((prev) => ({ ...prev, section: e.target.value }))}
                  className={INPUT_CLASS}
                >
                  <option value="">No Section (All)</option>
                  {SECTION_OPTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      Section {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Subject Select */}
            <div>
              <label htmlFor="assign-subject" className={LABEL_CLASS}>
                Subject <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="assign-subject"
                  value={form.subject}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, subject: e.target.value }));
                    setFieldErrors((prev) => ({ ...prev, subject: '' }));
                  }}
                  className={INPUT_WITH_ICON_CLASS}
                >
                  <option value="">Select Subject</option>
                  {availableSubjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>
              {fieldErrors.subject ? (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.subject}</p>
              ) : null}
            </div>

            {/* Day Select */}
            <div>
              <label htmlFor="assign-day" className={LABEL_CLASS}>
                Day (Mon-Sat) <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="assign-day"
                  value={form.day}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, day: e.target.value }));
                    setFieldErrors((prev) => ({ ...prev, day: '' }));
                  }}
                  className={INPUT_WITH_ICON_CLASS}
                >
                  {DAY_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              {fieldErrors.day ? (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.day}</p>
              ) : null}
            </div>

            {/* Period Select */}
            <div>
              <label htmlFor="assign-period" className={LABEL_CLASS}>
                Period (1-8) <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <ClockIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="assign-period"
                  value={form.period}
                  onChange={(e) => handlePeriodChange(e.target.value)}
                  className={INPUT_WITH_ICON_CLASS}
                >
                  {PERIOD_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      Period {p}
                    </option>
                  ))}
                </select>
              </div>
              {fieldErrors.period ? (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.period}</p>
              ) : null}
            </div>

            {/* Start & End Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="assign-start-time" className={LABEL_CLASS}>
                  Start Time
                </label>
                <input
                  id="assign-start-time"
                  type="time"
                  value={form.startTime}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, startTime: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="assign-end-time" className={LABEL_CLASS}>
                  End Time
                </label>
                <input
                  id="assign-end-time"
                  type="time"
                  value={form.endTime}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, endTime: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full md:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <PlusIcon className="w-[18px] h-[18px]" />
              <span>{saving ? 'Assigning...' : 'Save Assignment'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter & View Mode Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            <div>
              <label htmlFor="filter-teacher" className={LABEL_CLASS}>
                Teacher-wise Filter
              </label>
              <div className="relative">
                <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="filter-teacher"
                  value={filterTeacherId}
                  onChange={(e) => setFilterTeacherId(e.target.value)}
                  className={INPUT_WITH_ICON_CLASS}
                >
                  <option value="">All Teachers</option>
                  {teachers.map((t) => (
                    <option key={t._id || t.id} value={t._id || t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="filter-class" className={LABEL_CLASS}>
                Class-wise Filter
              </label>
              <div className="relative">
                <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="filter-class"
                  value={filterClass}
                  onChange={(e) => setFilterClass(e.target.value)}
                  className={INPUT_WITH_ICON_CLASS}
                >
                  <option value="">All Classes</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('teacher')}
              className={`h-[44px] px-4 rounded-[10px] text-sm font-semibold cursor-pointer transition-colors ${
                viewMode === 'teacher'
                  ? 'bg-blue-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Teacher-wise
            </button>
            <button
              type="button"
              onClick={() => setViewMode('class')}
              className={`h-[44px] px-4 rounded-[10px] text-sm font-semibold cursor-pointer transition-colors ${
                viewMode === 'class'
                  ? 'bg-blue-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Class-wise
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-[44px] px-4 rounded-[10px] text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Assign List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
          Loading assignments...
        </div>
      ) : assigns.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <LayersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Assignments Found</h3>
          <p className="text-sm text-slate-500">
            Add a new Class-Subject assignment using the form above.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedAssigns.map(([groupTitle, items]) => (
            <div key={groupTitle} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">{groupTitle}</h3>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                  {items.length} Assign
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((assign) => (
                  <TimetableCard
                    key={assign._id || assign.id}
                    assign={assign}
                    onDelete={handleDelete}
                    deleting={deletingId === (assign._id || assign.id)}
                  />
                ))}
              </div>
            </div>
          ))}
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
            itemLabel="assignments"
          />
        </div>
      )}

      <Toast
        open={toastOpen}
        title={toastTitle}
        subtitle={MESSAGES.SERVER_RETRY_SUBTITLE}
        onRetry={loadData}
        onClose={() => setToastOpen(false)}
      />
    </div>
  );
}

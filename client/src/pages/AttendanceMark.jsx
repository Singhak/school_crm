import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AttendanceCard from '../components/AttendanceCard';
import { MESSAGES } from '../constants/messages';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  FilterIcon,
  LayoutGridIcon,
  ListIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import { getAttendance, getClassList, markAttendance } from '../services/attendanceService';
import { getAssigns } from '../services/teacherService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function normalizeClassBase(name) {
  return String(name || '').replace(/-[A-Za-z0-9]+$/, '').trim().toLowerCase();
}

function getAttendanceUserRoleInfo() {
  try {
    const raw = window.localStorage.getItem('user');
    const u = raw ? JSON.parse(raw) : null;
    const primary = String((u && u.role) || '').toLowerCase();
    const extras = Array.isArray(u && u.extraRoles)
      ? u.extraRoles.map((r) => String(r || '').toLowerCase())
      : [];
    const all = new Set([primary, ...extras].filter(Boolean));
    const isPrincipalLike =
      all.has('principal') || all.has('admin') || all.has('schooladmin');
    const hasTeacherRole = all.has('teacher');
    return { isPrincipalLike, hasTeacherRole };
  } catch {
    return { isPrincipalLike: false, hasTeacherRole: false };
  }
}

function getTodayYMD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AttendanceMark() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(getTodayYMD);

  const [records, setRecords] = useState([]);
  const [alreadyMarked, setAlreadyMarked] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [dateError, setDateError] = useState('');
  const [classError, setClassError] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  // Teacher quick-marking controls
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [compactView, setCompactView] = useState(false);

  // Principal Read-Only / Override & Dual-Role (Principal + Teacher)
  const { isPrincipalLike, hasTeacherRole } = useMemo(
    () => getAttendanceUserRoleInfo(),
    []
  );
  const [assignedClassKeys, setAssignedClassKeys] = useState(new Set());
  const [principalOverride, setPrincipalOverride] = useState(false);

  const loadClassesAndInitial = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const [res, assignRes] = await Promise.all([
        getClassList(),
        isPrincipalLike && hasTeacherRole
          ? getAssigns().catch(() => ({ data: [] }))
          : Promise.resolve(null),
      ]);
      const dbClasses = Array.isArray(res.classes) ? res.classes : [];
      setClasses(dbClasses);

      if (assignRes && Array.isArray(assignRes.data)) {
        const keys = new Set(
          assignRes.data.map((a) => normalizeClassBase(a.className)).filter(Boolean)
        );
        setAssignedClassKeys(keys);
        const firstAssigned = dbClasses.find((c) => keys.has(normalizeClassBase(c)));
        setSelectedClass((prev) => prev || firstAssigned || dbClasses[0] || '');
      } else {
        setAssignedClassKeys(new Set());
        setSelectedClass((prev) => prev || dbClasses[0] || '');
      }
    } catch (err) {
      setFetchError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
    } finally {
      setLoading(false);
    }
  }, [isPrincipalLike, hasTeacherRole]);

  useEffect(() => {
    loadClassesAndInitial();
  }, [loadClassesAndInitial]);

  const loadAttendanceData = useCallback(async (className, date) => {
    if (!className || !date) {
      setRecords([]);
      setAlreadyMarked(false);
      return;
    }

    setLoading(true);
    setFetchError('');
    setSaveSuccess('');
    setSaveError('');

    try {
      const res = await getAttendance({ className, date });
      const data = (res && res.data) || {};
      const rows = Array.isArray(data.records) ? data.records : [];
      setRecords(rows);
      setAlreadyMarked(Boolean(data.alreadyMarked));
    } catch (err) {
      setFetchError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedClass && selectedDate) {
      loadAttendanceData(selectedClass, selectedDate);
    }
  }, [selectedClass, selectedDate, loadAttendanceData]);

  function handleDateChange(e) {
    const nextDate = e.target.value;
    setSelectedDate(nextDate);
    setSaveSuccess('');
    setSaveError('');
    if (nextDate && nextDate > getTodayYMD()) {
      setDateError(MESSAGES.ATTENDANCE_FUTURE_DATE);
    } else {
      setDateError('');
    }
  }

  function handleClassChange(e) {
    const nextClass = e.target.value;
    setSelectedClass(nextClass);
    setPrincipalOverride(false);
    setClassError(nextClass ? '' : MESSAGES.ATTENDANCE_CLASS_REQUIRED);
    setSaveSuccess('');
    setSaveError('');
  }

  function handleStatusChange(studentId, nextStatus) {
    setSaveSuccess('');
    setSaveError('');
    setRecords((prev) =>
      prev.map((row) =>
        String(row.studentId) === String(studentId)
          ? { ...row, status: nextStatus }
          : row
      )
    );
  }

  function handleMarkAll(nextStatus) {
    setSaveSuccess('');
    setSaveError('');
    setRecords((prev) => prev.map((row) => ({ ...row, status: nextStatus })));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaveSuccess('');
    setSaveError('');

    if (!selectedClass) {
      setClassError(MESSAGES.ATTENDANCE_CLASS_REQUIRED);
      return;
    }
    if (!selectedDate) {
      setDateError('Please select a valid date.');
      return;
    }
    if (selectedDate > getTodayYMD()) {
      setDateError(MESSAGES.ATTENDANCE_FUTURE_DATE);
      setSaveError(MESSAGES.ATTENDANCE_FUTURE_DATE);
      return;
    }
    if (records.length === 0) {
      setSaveError('No students found in this class.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        className: selectedClass,
        date: selectedDate,
        records: records.map((r) => ({
          studentId: r.studentId,
          status: r.status || 'Present',
        })),
      };
      const res = await markAttendance(payload);
      setSaveSuccess((res && res.message) || 'Attendance saved successfully.');
      await loadAttendanceData(selectedClass, selectedDate);
      setSaveSuccess((res && res.message) || 'Attendance saved successfully.');
    } catch (err) {
      setSaveError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setSaving(false);
    }
  }

  const isSelectedClassAssigned = useMemo(() => {
    if (!selectedClass) return false;
    if (!isPrincipalLike) return true;
    return hasTeacherRole && assignedClassKeys.has(normalizeClassBase(selectedClass));
  }, [selectedClass, isPrincipalLike, hasTeacherRole, assignedClassKeys]);

  const isReadOnly = isPrincipalLike && !isSelectedClassAssigned && !principalOverride;

  const { assignedClassesList, otherClassesList } = useMemo(() => {
    if (!isPrincipalLike || !hasTeacherRole || assignedClassKeys.size === 0) {
      return { assignedClassesList: [], otherClassesList: classes };
    }
    const assigned = [];
    const others = [];
    classes.forEach((cls) => {
      if (assignedClassKeys.has(normalizeClassBase(cls))) {
        assigned.push(cls);
      } else {
        others.push(cls);
      }
    });
    return { assignedClassesList: assigned, otherClassesList: others };
  }, [classes, isPrincipalLike, hasTeacherRole, assignedClassKeys]);

  const totalCount = records.length;
  const presentCount = records.filter((r) => (r.status || 'Present') === 'Present').length;
  const absentCount = records.filter((r) => r.status === 'Absent').length;
  const lateCount = records.filter((r) => r.status === 'Late').length;

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      const st = r.status || 'Present';
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (!q) return true;
      const name = String(r.student_name || '').toLowerCase();
      const adm = String(r.admission_no || '').toLowerCase();
      const roll = String(r.roll_no || '').toLowerCase();
      return name.includes(q) || adm.includes(q) || roll.includes(q);
    });
  }, [records, searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Class + Date Selection Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="attendance-class" className={LABEL_CLASS}>
              Class <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="attendance-class"
                value={selectedClass}
                onChange={handleClassChange}
                className={INPUT_CLASS}
              >
                <option value="">Select Class</option>
                {assignedClassesList.length > 0 ? (
                  <>
                    <optgroup label="My Assigned Classes">
                      {assignedClassesList.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </optgroup>
                    {otherClassesList.length > 0 ? (
                      <optgroup label="All Other Classes (Principal View)">
                        {otherClassesList.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </>
                ) : (
                  classes.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))
                )}
              </select>
            </div>
            {classError ? (
              <p className="text-xs text-red-600 mt-1">{classError}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="attendance-date" className={LABEL_CLASS}>
              Date <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="attendance-date"
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                className={INPUT_CLASS}
              />
            </div>
            {dateError ? (
              <p className="text-xs text-red-600 mt-1">{dateError}</p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Error State with Retry */}
      {fetchError ? (
        <div
          className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">{fetchError}</p>
              <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              selectedClass
                ? loadAttendanceData(selectedClass, selectedDate)
                : loadClassesAndInitial()
            }
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* Feedback Banners */}
      {saveSuccess ? (
        <div
          className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center gap-3 text-green-700"
          role="status"
        >
          <CheckCircleIcon className="w-5 h-5 text-green-600 shrink-0" />
          <p className="text-sm font-semibold">{saveSuccess}</p>
        </div>
      ) : null}

      {saveError ? (
        <div
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3 text-red-600"
          role="alert"
        >
          <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0" />
          <p className="text-sm font-semibold">{saveError}</p>
        </div>
      ) : null}

      {alreadyMarked && !saveSuccess ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 text-amber-800">
          <AlertCircleIcon className="w-5 h-5 text-amber-600 shrink-0" />
          <p className="text-sm font-medium">
            Attendance for this class has already been marked today. Saved statuses are shown below.
          </p>
        </div>
      ) : null}

      {/* Student List / Loading / Empty State */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
          Loading students...
        </div>
      ) : !fetchError && records.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            No Students in This Class
          </h3>
          <p className="text-sm text-slate-500">
            {selectedClass
              ? `No active students found in ${selectedClass}.`
              : 'Select a class above to mark attendance.'}
          </p>
        </div>
      ) : !fetchError ? (
        <form onSubmit={handleSave} className="space-y-4 pb-20">
          {/* Principal Read-Only / Override or Dual-Role Banner */}
          {isPrincipalLike && selectedClass ? (
            isSelectedClassAssigned ? (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-medium text-blue-800">
                  <strong>{selectedClass}</strong> is in your assigned classes (Teacher Role) — ready to mark attendance.
                </p>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-medium text-slate-700">
                  {principalOverride ? (
                    <>
                      <strong>Principal Override active:</strong> You can mark or update attendance for <strong>{selectedClass}</strong>.
                    </>
                  ) : (
                    <>
                      <strong>Principal View (Read-Only):</strong> Daily attendance is marked by the assigned class teacher. Use override only if the teacher is unavailable.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setPrincipalOverride((prev) => !prev)}
                  className={`h-[36px] px-3.5 rounded-[10px] text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                    principalOverride
                      ? 'border border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                      : 'bg-blue-700 hover:bg-blue-800 text-white'
                  }`}
                >
                  {principalOverride
                    ? 'Cancel Override (Read-Only)'
                    : 'Mark Attendance (Principal Override)'}
                </button>
              </div>
            )
          ) : null}

          {/* Quick Roll-Call Toolbar: Search, Filter, Bulk Actions, View Toggle */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <SearchIcon className="w-[18px] h-[18px] text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, roll no, or admission no..."
                  className="w-full h-[40px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
                />
              </div>

              {/* Bulk Actions & View Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving || isReadOnly}
                  onClick={() => handleMarkAll('Present')}
                  className="h-[38px] px-3 rounded-[10px] border border-green-200 bg-green-50 hover:bg-green-100 text-xs font-semibold text-green-800 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  Mark All Present
                </button>
                <button
                  type="button"
                  disabled={saving || isReadOnly}
                  onClick={() => handleMarkAll('Absent')}
                  className="h-[38px] px-3 rounded-[10px] border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  Mark All Absent
                </button>

                <div className="inline-flex rounded-[10px] border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setCompactView(false)}
                    title="Card View"
                    className={`h-[32px] px-2.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      !compactView
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGridIcon className="w-3.5 h-3.5" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompactView(true)}
                    title="Compact Roll-Call View"
                    className={`h-[32px] px-2.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      compactView
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ListIcon className="w-3.5 h-3.5" />
                    <span>Compact</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              {[
                { key: 'All', label: `All (${totalCount})` },
                { key: 'Present', label: `Present (${presentCount})` },
                { key: 'Absent', label: `Absent (${absentCount})` },
                { key: 'Late', label: `Late (${lateCount})` },
              ].map((pill) => {
                const active = statusFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setStatusFilter(pill.key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
              No students match your current search or status filter.
            </div>
          ) : (
            <div
              className={
                compactView
                  ? 'space-y-2'
                  : 'grid grid-cols-1 md:grid-cols-2 gap-4'
              }
            >
              {filteredRecords.map((student) => (
                <AttendanceCard
                  key={student.studentId}
                  student={student}
                  onStatusChange={handleStatusChange}
                  disabled={saving || isReadOnly}
                  compact={compactView}
                />
              ))}
            </div>
          )}

          {/* Sticky Bottom Save Bar */}
          <div className="sticky bottom-20 md:bottom-3 z-20 bg-white rounded-2xl border border-slate-200 shadow-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-medium text-slate-700">
              <span>
                Present: <strong className="text-green-700">{presentCount}</strong>
              </span>
              <span>•</span>
              <span>
                Absent: <strong className="text-red-600">{absentCount}</strong>
              </span>
              <span>•</span>
              <span>
                Late: <strong className="text-amber-600">{lateCount}</strong>
              </span>
            </div>
            {isReadOnly ? (
              <span className="inline-flex items-center px-3.5 py-2 rounded-[10px] bg-slate-100 text-xs font-semibold text-slate-600">
                Read-Only Mode
              </span>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto h-[42px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
              >
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            )}
          </div>
        </form>
      ) : null}
    </div>
  );
}

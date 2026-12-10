import React, { useCallback, useEffect, useState } from 'react';
import AttendanceCard from '../components/AttendanceCard';
import ReportCard from '../components/ReportCard';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  FilterIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import { getAttendance, getClassList, markAttendance } from '../services/attendanceService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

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

  const loadClassesAndInitial = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const res = await getClassList();
      const dbClasses = Array.isArray(res.classes) ? res.classes : [];
      setClasses(dbClasses);
      setSelectedClass((prev) => prev || dbClasses[0] || '');
    } catch (err) {
      setFetchError(
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
      );
    } finally {
      setLoading(false);
    }
  }, []);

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
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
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
      setDateError('Future date par Attendance nahi mark kar sakte');
    } else {
      setDateError('');
    }
  }

  function handleClassChange(e) {
    const nextClass = e.target.value;
    setSelectedClass(nextClass);
    setClassError(nextClass ? '' : 'Class select karna zaroori hai');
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

  async function handleSave(e) {
    e.preventDefault();
    setSaveSuccess('');
    setSaveError('');

    if (!selectedClass) {
      setClassError('Class select karna zaroori hai');
      return;
    }
    if (!selectedDate) {
      setDateError('Sahi date select karo');
      return;
    }
    if (selectedDate > getTodayYMD()) {
      setDateError('Future date par Attendance nahi mark kar sakte');
      setSaveError('Future date par Attendance nahi mark kar sakte');
      return;
    }
    if (records.length === 0) {
      setSaveError('Is Class me koi Student nahi hai');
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
      setSaveSuccess((res && res.message) || 'Attendance save ho gayi');
      await loadAttendanceData(selectedClass, selectedDate);
      setSaveSuccess((res && res.message) || 'Attendance save ho gayi');
    } catch (err) {
      setSaveError(err.message || 'Attendance save karne me error aaya');
    } finally {
      setSaving(false);
    }
  }

  const totalCount = records.length;
  const presentCount = records.filter((r) => r.status === 'Present').length;
  const absentCount = records.filter((r) => r.status === 'Absent').length;
  const lateCount = records.filter((r) => r.status === 'Late').length;

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        aria-label="Attendance Stats"
      >
        <ReportCard
          title="Total Students"
          value={totalCount}
          tone="primary"
          Icon={UsersIcon}
        />
        <ReportCard
          title="Present"
          value={presentCount}
          tone="green"
          Icon={CheckCircleIcon}
        />
        <ReportCard
          title="Absent"
          value={absentCount}
          tone="red"
          Icon={AlertCircleIcon}
        />
        <ReportCard
          title="Late"
          value={lateCount}
          tone="amber"
          Icon={ClockIcon}
        />
      </section>

      {/* Class + Date Selection Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="attendance-class" className={LABEL_CLASS}>
              Class / कक्षा <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="attendance-class"
                value={selectedClass}
                onChange={handleClassChange}
                className={INPUT_CLASS}
              >
                <option value="">Class select karo</option>
                {classes.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
            {classError ? (
              <p className="text-xs text-red-600 mt-1">{classError}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="attendance-date" className={LABEL_CLASS}>
              Date / तारीख <span className="text-red-600">*</span>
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
              <p className="text-xs text-red-600 mt-0.5">Server chal raha hai? Check karo</p>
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
            Is Class ki Attendance aaj ho chuki hai. Niche saved status dikh raha hai.
          </p>
        </div>
      ) : null}

      {/* Student List / Loading / Empty State */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
          Students load ho rahe hain...
        </div>
      ) : !fetchError && records.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Is Class me koi Student nahi hai
          </h3>
          <p className="text-sm text-slate-500">
            {selectedClass
              ? `${selectedClass} me abhi koi active student nahi mila.`
              : 'Attendance mark karne ke liye upar se Class select karein.'}
          </p>
        </div>
      ) : !fetchError ? (
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {records.map((student) => (
              <AttendanceCard
                key={student.studentId}
                student={student}
                onStatusChange={handleStatusChange}
                disabled={saving}
              />
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full md:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
            >
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

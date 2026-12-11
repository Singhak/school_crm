import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  FilterIcon,
  RefreshIcon,
  UsersIcon,
  XCircleIcon,
} from '../components/Icons';
import { getTeacherReport } from '../services/teacherService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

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

const ATTENDANCE_BADGE_MAP = {
  Present: 'bg-green-100 text-green-800',
  Absent: 'bg-red-100 text-red-800',
  Late: 'bg-amber-100 text-amber-800',
  Leave: 'bg-blue-100 text-blue-800',
  'Not Marked': 'bg-slate-100 text-slate-600',
};

function getTodayYMD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function TeacherReport({ onOpenLedger }) {
  const [date, setDate] = useState(getTodayYMD());
  const [subject, setSubject] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async (filterDate, filterSubject) => {
    setLoading(true);
    setError('');
    try {
      const res = await getTeacherReport({
        date: filterDate,
        subject: filterSubject,
      });
      setReport(res.data || null);
    } catch (err) {
      setError(
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
      );
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport(date, subject);
  }, [loadReport]);

  function handleFilterSubmit(e) {
    e.preventDefault();
    loadReport(date, subject);
  }

  function handleReset() {
    const today = getTodayYMD();
    setDate(today);
    setSubject('');
    loadReport(today, '');
  }

  const summary = report || {
    totalTeachers: 0,
    presentToday: 0,
    absentToday: 0,
    onLeaveToday: 0,
    inactiveTeachers: 0,
    teachers: [],
  };

  const rows = Array.isArray(summary.teachers) ? summary.teachers : [];

  return (
    <div className="space-y-6">
      {/* 5 Report Stats Cards */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5"
        aria-label="Teacher Report Stats"
      >
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Teachers</p>
            <p
              className="text-[28px] font-bold text-slate-900 mt-1"
              data-testid="stat-total-teachers"
            >
              {summary.totalTeachers}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <UsersIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Present Today</p>
            <p
              className="text-[28px] font-bold text-green-600 mt-1"
              data-testid="stat-present-today"
            >
              {summary.presentToday}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Absent Today</p>
            <p
              className="text-[28px] font-bold text-red-600 mt-1"
              data-testid="stat-absent-today"
            >
              {summary.absentToday}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <XCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">On Leave Today</p>
            <p
              className="text-[28px] font-bold text-amber-500 mt-1"
              data-testid="stat-on-leave-today"
            >
              {summary.onLeaveToday}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <CalendarIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Inactive Teachers</p>
            <p
              className="text-[28px] font-bold text-slate-700 mt-1"
              data-testid="stat-inactive-teachers"
            >
              {summary.inactiveTeachers}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <ClipboardListIcon className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Filter Card */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
        <form
          onSubmit={handleFilterSubmit}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
        >
          <div>
            <label htmlFor="teacher-report-date" className={LABEL_CLASS}>
              Date / तारीख
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="teacher-report-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${INPUT_CLASS} pl-9`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="teacher-report-subject" className={LABEL_CLASS}>
              Subject / विषय
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="teacher-report-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={`${INPUT_CLASS} pl-9`}
              >
                <option value="">All Subjects</option>
                {SUBJECT_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Apply Filter'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="h-[44px] px-4 rounded-[10px] text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      {/* Error State */}
      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-medium text-red-600">
            <AlertCircleIcon className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadReport(date, subject)}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-600 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-red-100/50"
          >
            <RefreshIcon className="w-4 h-4" />
            Retry
          </button>
        </div>
      ) : null}

      {/* Teacher Summary Table */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Teacher Daily Report ({summary.date || date})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Correction ke baad % aur daily count automatically update hote hain
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Teacher Report load ho rahi hai...
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <UsersIcon className="w-6 h-6" />
            </div>
            <p className="text-base font-semibold text-slate-900">Koi Teacher nahi mila</p>
            <p className="text-sm text-slate-500 mt-1">
              Filter reset karke dobara check karo
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                  <th className="px-4 py-3.5">Teacher Naam</th>
                  <th className="px-4 py-3.5">Subjects</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date Status</th>
                  <th className="px-4 py-3.5">Total Days</th>
                  <th className="px-4 py-3.5">Present</th>
                  <th className="px-4 py-3.5">Absent</th>
                  <th className="px-4 py-3.5">%</th>
                  {onOpenLedger ? <th className="px-4 py-3.5">Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const todayCls =
                    ATTENDANCE_BADGE_MAP[row.todayStatus] || 'bg-slate-100 text-slate-700';
                  return (
                    <tr
                      key={row._id}
                      className="bg-white border-b border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-4 py-3.5 text-sm font-semibold text-slate-900 whitespace-nowrap">
                        {row.name}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600">
                        {row.subjects && row.subjects.length > 0
                          ? row.subjects.join(', ')
                          : '-'}
                      </td>
                      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                            row.status === 'Active'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${todayCls}`}
                        >
                          {row.todayStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
                        {row.totalDays}
                      </td>
                      <td className="px-4 py-3.5 text-sm font-semibold text-green-600 whitespace-nowrap">
                        {row.present}
                      </td>
                      <td className="px-4 py-3.5 text-sm font-semibold text-red-600 whitespace-nowrap">
                        {row.absent}
                      </td>
                      <td className="px-4 py-3.5 text-sm font-bold text-blue-700 whitespace-nowrap">
                        {row.percentage}%
                      </td>
                      {onOpenLedger ? (
                        <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenLedger(row._id)}
                            className="h-[36px] px-3 rounded-[10px] border border-blue-700 bg-white text-blue-700 hover:bg-blue-50 text-xs font-semibold cursor-pointer transition-colors"
                          >
                            View Ledger
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

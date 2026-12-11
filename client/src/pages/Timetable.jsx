import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ReportCard from '../components/ReportCard';
import {
  AlertCircleIcon,
  CalendarIcon,
  ClockIcon,
  FilterIcon,
  LayersIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import { deleteAssign, getTimetable } from '../services/teacherService';
import { MESSAGES } from '../constants/messages';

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

const DAY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const INPUT_WITH_ICON_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function Timetable({ onGoToAssign }) {
  const [className, setClassName] = useState('');
  const [day, setDay] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const loadTimetable = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTimetable({ className, day });
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Timetable lane me error aaya');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [className, day]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const stats = useMemo(() => {
    const teacherSet = new Set();
    const classSet = new Set();
    const subjectSet = new Set();

    rows.forEach((item) => {
      if (item.teacherId) teacherSet.add(String(item.teacherId));
      if (item.className) classSet.add(item.className);
      if (item.subject) subjectSet.add(item.subject);
    });

    return {
      totalAssign: rows.length,
      totalTeachers: teacherSet.size,
      totalClasses: classSet.size,
      totalSubjects: subjectSet.size,
    };
  }, [rows]);

  async function handleDelete(row) {
    const id = row._id || row.id;
    if (!id) return;
    setDeletingId(id);
    try {
      await deleteAssign(id);
      await loadTimetable();
    } catch (err) {
      setError(err.message || MESSAGES.DELETE_FAILED);
    } finally {
      setDeletingId('');
    }
  }

  function handleReset() {
    setClassName('');
    setDay('');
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

      {/* Filter Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="timetable-class" className={LABEL_CLASS}>
                Filter by Class
              </label>
              <div className="relative">
                <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="timetable-class"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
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

            <div>
              <label htmlFor="timetable-day" className={LABEL_CLASS}>
                Filter by Day
              </label>
              <div className="relative">
                <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="timetable-day"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  className={INPUT_WITH_ICON_CLASS}
                >
                  <option value="">All Days</option>
                  {DAY_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadTimetable}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshIcon className="w-[18px] h-[18px]" />
              <span>Filter</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="h-[44px] px-4 rounded-[10px] text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Timetable Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
          Loading timetable...
        </div>
      ) : error ? (
        <div className="bg-red-50 rounded-2xl border border-red-200 p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircleIcon className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-red-700">{error}</p>
          <p className="text-sm text-red-600">{MESSAGES.SERVER_UNREACHABLE}</p>
          <button
            type="button"
            onClick={loadTimetable}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Retry</span>
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Timetable Found</h3>
          <p className="text-sm text-slate-500">
            No teacher is assigned for the selected class or day yet.
          </p>
          {onGoToAssign ? (
            <button
              type="button"
              onClick={onGoToAssign}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <LayersIcon className="w-[18px] h-[18px]" />
              <span>Assign Teacher</span>
            </button>
          ) : null}
        </div>
      ) : (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 text-sm font-semibold text-slate-700">Period</th>
                  <th className="px-5 py-3.5 text-sm font-semibold text-slate-700">Subject</th>
                  <th className="px-5 py-3.5 text-sm font-semibold text-slate-700">Teacher</th>
                  <th className="px-5 py-3.5 text-sm font-semibold text-slate-700">Class</th>
                  <th className="px-5 py-3.5 text-sm font-semibold text-slate-700">Day</th>
                  <th className="px-5 py-3.5 text-sm font-semibold text-slate-700">Time</th>
                  <th className="px-5 py-3.5 text-sm font-semibold text-slate-700 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const rowId = row._id || row.id;
                  const timeText =
                    row.startTime && row.endTime
                      ? `${row.startTime} - ${row.endTime}`
                      : row.startTime || row.endTime || '-';
                  return (
                    <tr
                      key={rowId}
                      className="bg-white border-b border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-5 py-3.5 text-sm font-semibold text-slate-900">
                        Period {row.period}
                      </td>
                      <td className="px-5 py-3.5 text-sm font-medium text-slate-900">
                        {row.subject}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-700">
                        {row.teacherName || '-'}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-700">{row.className}</td>
                      <td className="px-5 py-3.5 text-sm">
                        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          {row.day}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-500">{timeText}</td>
                      <td className="px-5 py-3.5 text-sm text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          disabled={deletingId === rowId}
                          className="h-[36px] px-3 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-600 cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === rowId ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

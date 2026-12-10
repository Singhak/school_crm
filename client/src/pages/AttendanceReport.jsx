import React, { useCallback, useEffect, useState } from 'react';
import ReportCard from '../components/ReportCard';
import {
  AlertCircleIcon,
  BarChartIcon,
  CalendarIcon,
  CheckCircleIcon,
  FilterIcon,
  LayersIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import {
  getClassList,
  getClassWise,
  getDailyReport,
  getReportSummary,
  getStudentWise,
} from '../services/attendanceService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

const STATUS_BADGE = {
  Present: 'bg-green-100 text-green-800',
  Absent: 'bg-red-100 text-red-800',
  Late: 'bg-amber-100 text-amber-800',
  Leave: 'bg-blue-100 text-blue-800',
};

function getCurrentMonthValue() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getTodayDateValue() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AttendanceReport() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [month, setMonth] = useState(getCurrentMonthValue());
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dailyDate, setDailyDate] = useState(getTodayDateValue());

  const [filterError, setFilterError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);

  const [summary, setSummary] = useState({
    totalStudents: 0,
    presentToday: 0,
    absentToday: 0,
    averagePercentage: 0,
    totalRecords: 0,
    lowAttendanceCount: 0,
  });
  const [studentWise, setStudentWise] = useState([]);
  const [classWise, setClassWise] = useState([]);
  const [dailyRecords, setDailyRecords] = useState([]);

  const loadClasses = useCallback(async () => {
    try {
      const res = await getClassList();
      if (res && Array.isArray(res.classes)) {
        setClasses(res.classes);
      }
    } catch {
      // Class list error will surface in main load if server is down
    }
  }, []);

  const loadReports = useCallback(
    async ({
      className = '',
      targetMonth = getCurrentMonthValue(),
      from = '',
      to = '',
      date = getTodayDateValue(),
    } = {}) => {
      setLoading(true);
      setLoadError('');
      try {
        const [summaryRes, studentRes, classRes, dailyRes] = await Promise.all([
          getReportSummary({ className, month: targetMonth, from, to }),
          getStudentWise({ className, month: targetMonth, from, to }),
          getClassWise({ className, month: targetMonth, from, to }),
          getDailyReport({ date, className }),
        ]);

        setSummary(
          (summaryRes && summaryRes.data) || {
            totalStudents: 0,
            presentToday: 0,
            absentToday: 0,
            averagePercentage: 0,
            totalRecords: 0,
            lowAttendanceCount: 0,
          }
        );
        setStudentWise(
          studentRes && studentRes.data && Array.isArray(studentRes.data.records)
            ? studentRes.data.records
            : []
        );
        setClassWise(
          classRes && classRes.data && Array.isArray(classRes.data.classes)
            ? classRes.data.classes
            : []
        );
        setDailyRecords(
          dailyRes && dailyRes.data && Array.isArray(dailyRes.data.records)
            ? dailyRes.data.records
            : []
        );
      } catch (err) {
        setLoadError(
          err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadClasses();
    loadReports({
      className: '',
      targetMonth: getCurrentMonthValue(),
      from: '',
      to: '',
      date: getTodayDateValue(),
    });
  }, [loadClasses, loadReports]);

  function handleApplyFilter(e) {
    e.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      setFilterError('From date, To date se badi nahi ho sakti');
      return;
    }
    setFilterError('');
    loadReports({
      className: selectedClass,
      targetMonth: month,
      from: fromDate,
      to: toDate,
      date: dailyDate,
    });
  }

  function handleResetFilter() {
    const currentMonth = getCurrentMonthValue();
    const today = getTodayDateValue();
    setSelectedClass('');
    setMonth(currentMonth);
    setFromDate('');
    setToDate('');
    setDailyDate(today);
    setFilterError('');
    loadReports({
      className: '',
      targetMonth: currentMonth,
      from: '',
      to: '',
      date: today,
    });
  }

  function handleMonthChange(nextMonth) {
    setMonth(nextMonth);
    setFromDate('');
    setToDate('');
    setFilterError('');
    loadReports({
      className: selectedClass,
      targetMonth: nextMonth,
      from: '',
      to: '',
      date: dailyDate,
    });
  }

  function handleClassChange(nextClass) {
    setSelectedClass(nextClass);
    setFilterError('');
    loadReports({
      className: nextClass,
      targetMonth: month,
      from: fromDate,
      to: toDate,
      date: dailyDate,
    });
  }

  function handleDailyDateChange(nextDate) {
    setDailyDate(nextDate);
    loadReports({
      className: selectedClass,
      targetMonth: month,
      from: fromDate,
      to: toDate,
      date: nextDate,
    });
  }

  const hasMonthlyAttendance = Number(summary.totalRecords || 0) > 0 && studentWise.length > 0;

  return (
    <section className="space-y-6">
      {/* 4 Summary Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <ReportCard
          title="Total Students"
          value={summary.totalStudents ?? 0}
          subtitle={selectedClass ? `Class ${selectedClass}` : 'Sabhi Active Classes'}
          tone="primary"
          Icon={UsersIcon}
        />
        <ReportCard
          title="Present Today"
          value={summary.presentToday ?? 0}
          subtitle="Aaj Present Students"
          tone="green"
          Icon={CheckCircleIcon}
        />
        <ReportCard
          title="Absent Today"
          value={summary.absentToday ?? 0}
          subtitle="Aaj Absent Students"
          tone="red"
          Icon={AlertCircleIcon}
        />
        <ReportCard
          title="Average % This Month"
          value={`${summary.averagePercentage ?? 0}%`}
          subtitle={
            summary.lowAttendanceCount > 0
              ? `${summary.lowAttendanceCount} Low (<75%)`
              : 'Monthly Attendance Avg'
          }
          tone={
            summary.totalRecords > 0 && summary.averagePercentage < 75 ? 'red' : 'primary'
          }
          Icon={BarChartIcon}
        />
      </div>

      {/* Server Error Box with Retry */}
      {loadError ? (
        <div
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">{loadError}</p>
              <p className="text-xs text-red-600 mt-0.5">Server chal raha hai? Check karo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              loadReports({
                className: selectedClass,
                targetMonth: month,
                from: fromDate,
                to: toDate,
                date: dailyDate,
              })
            }
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* Filter Card */}
      <form
        onSubmit={handleApplyFilter}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <FilterIcon className="w-[18px] h-[18px] text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">Report Filters</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="report-class" className={LABEL_CLASS}>
              Class
            </label>
            <div className="relative">
              <LayersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="report-class"
                value={selectedClass}
                onChange={(e) => handleClassChange(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls} value={cls}>
                    Class {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="report-month" className={LABEL_CLASS}>
              Month
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="report-month"
                type="month"
                value={month}
                onChange={(e) => handleMonthChange(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="report-from" className={LABEL_CLASS}>
              From Date
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="report-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="report-to" className={LABEL_CLASS}>
              To Date
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="report-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {filterError ? (
          <p className="text-xs font-medium text-red-600" role="alert">
            {filterError}
          </p>
        ) : null}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <FilterIcon className="w-4 h-4" />
            <span>{loading ? 'Loading...' : 'Apply Filter'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetFilter}
            className="w-full sm:w-auto h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-sm font-semibold cursor-pointer"
          >
            Reset
          </button>
        </div>
      </form>

      {/* Student-wise Attendance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Student-wise Report</h3>
            <p className="text-xs text-slate-500">
              % = Present / Total * 100 | 75% se kam attendance Red me highlight hogi
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1 rounded-full self-start sm:self-auto">
            Total: {hasMonthlyAttendance ? studentWise.length : 0}
          </span>
        </div>

        {!hasMonthlyAttendance ? (
          <div className="p-10 text-center flex flex-col items-center gap-3" data-testid="empty-state">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <h4 className="text-base font-semibold text-slate-900">
              Koi Attendance Record nahi mila
            </h4>
            <p className="text-sm text-slate-500 max-w-md">
              Is month ya filter ke liye koi attendance data nahi hai. Dusra month select karein ya
              filter reset karein.
            </p>
            <button
              type="button"
              onClick={handleResetFilter}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              Current Month Dekho
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                  <th className="py-3 px-4">Naam</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4 text-center">Total Days</th>
                  <th className="py-3 px-4 text-center">Present</th>
                  <th className="py-3 px-4 text-center">Absent</th>
                  <th className="py-3 px-4 text-center">Late</th>
                  <th className="py-3 px-4 text-center">Leave</th>
                  <th className="py-3 px-4 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {studentWise.map((row) => {
                  const isLow = Boolean(row.isLowAttendance || (row.totalDays > 0 && row.percentage < 75));
                  return (
                    <tr
                      key={row.studentId}
                      data-low-attendance={isLow ? 'true' : 'false'}
                      className={`border-b border-slate-100 text-sm transition-colors ${
                        isLow
                          ? 'bg-red-50 text-red-800 hover:bg-red-100/70'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>{row.student_name}</div>
                        {row.roll_no ? (
                          <span className="text-xs font-normal text-slate-500">
                            Roll: {row.roll_no}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 px-4">Class {row.class_name}</td>
                      <td className="py-3 px-4 text-center font-medium">{row.totalDays}</td>
                      <td className="py-3 px-4 text-center font-medium text-green-700">
                        {row.present}
                      </td>
                      <td className="py-3 px-4 text-center font-medium text-red-600">
                        {row.absent}
                      </td>
                      <td className="py-3 px-4 text-center font-medium text-amber-700">
                        {row.late}
                      </td>
                      <td className="py-3 px-4 text-center font-medium text-blue-700">
                        {row.leave}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                            isLow
                              ? 'bg-red-100 text-red-800'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {row.percentage}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Class-wise Summary + Daily List (2 Columns on Desktop, 1 Column on Mobile) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Class-wise Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-lg font-semibold text-slate-900">Class-wise Summary</h3>
            <p className="text-xs text-slate-500">Har Class ke Total Students aur Avg %</p>
          </div>

          {classWise.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
                <LayersIcon className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-900">Koi Class data nahi mila</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                    <th className="py-3 px-4">Class</th>
                    <th className="py-3 px-4 text-center">Total Students</th>
                    <th className="py-3 px-4 text-right">Avg %</th>
                  </tr>
                </thead>
                <tbody>
                  {classWise.map((cls) => {
                    const isLow = cls.totalRecords > 0 && cls.averagePercentage < 75;
                    return (
                      <tr
                        key={cls.className}
                        className="bg-white border-b border-slate-100 hover:bg-slate-50 text-sm text-slate-700"
                      >
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          Class {cls.className}
                        </td>
                        <td className="py-3 px-4 text-center">{cls.totalStudents}</td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                              isLow
                                ? 'bg-red-100 text-red-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {cls.averagePercentage}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Daily List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Daily List</h3>
              <p className="text-xs text-slate-500">Date, Student aur Status</p>
            </div>
            <div className="relative w-full sm:w-44">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                aria-label="Daily Report Date"
                value={dailyDate}
                onChange={(e) => handleDailyDateChange(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {dailyRecords.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-900">
                Is date par koi Attendance nahi mili
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyRecords.map((item) => (
                    <tr
                      key={item._id || `${item.studentId}-${item.date}`}
                      className="bg-white border-b border-slate-100 hover:bg-slate-50 text-sm text-slate-700"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">{item.date}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.student_name}</div>
                        <span className="text-xs text-slate-500">Class {item.className}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                            STATUS_BADGE[item.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

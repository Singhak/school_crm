import React, { useCallback, useEffect, useState } from 'react';
import AbsentCard from '../components/AbsentCard';
import ReportCard from '../components/ReportCard';
import Pagination from '../components/Pagination';
import { MESSAGES } from '../constants/messages';
import {
  AlertCircleIcon,
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  FilterIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import { getAbsent } from '../services/attendanceService';
import { sendAlert, sendBulkAlert } from '../services/notificationService';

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

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function getTodayYMD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AbsentList() {
  const [selectedDate, setSelectedDate] = useState(getTodayYMD);
  const [selectedClass, setSelectedClass] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  const [absentList, setAbsentList] = useState([]);
  const [stats, setStats] = useState({
    totalAbsent: 0,
    alertSentToday: 0,
    pendingAlert: 0,
    totalStudents: 0,
  });

  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState('');

  const [sendingMap, setSendingMap] = useState({});
  const [successMap, setSuccessMap] = useState({});
  const [errorMap, setErrorMap] = useState({});

  const [isBulkSending, setIsBulkSending] = useState(false);
  const [bulkSuccess, setBulkSuccess] = useState('');
  const [bulkError, setBulkError] = useState('');

  const loadAbsentList = useCallback(async ({ date = '', className = '', search = '', page: p = 1, limit: l = 20 } = {}) => {
    setLoading(true);
    setListError('');
    try {
      const res = await getAbsent({ date, className, search, page: p, limit: l });
      const rows = Array.isArray(res.data) ? res.data : [];
      setAbsentList(rows);
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
      if (res.stats) {
        setStats(res.stats);
      } else {
        const pending = rows.filter((r) => !r.alertedToday).length;
        const sent = rows.filter((r) => r.alertedToday).length;
        setStats({
          totalAbsent: rows.length,
          alertSentToday: sent,
          pendingAlert: pending,
          totalStudents: 0,
        });
      }
    } catch (err) {
      setListError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
      setAbsentList([]);
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
  }, [selectedDate, selectedClass]);

  useEffect(() => {
    loadAbsentList({ date: selectedDate, className: selectedClass, search: appliedSearch, page, limit });
  }, [loadAbsentList, selectedDate, selectedClass, appliedSearch, page, limit]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchTerm);
  }

  function handleResetFilters() {
    const today = getTodayYMD();
    setSelectedDate(today);
    setSelectedClass('');
    setSearchTerm('');
    setAppliedSearch('');
    setPage(1);
    setSuccessMap({});
    setErrorMap({});
    setBulkSuccess('');
    setBulkError('');
    loadAbsentList({ date: today, className: '', search: '' });
  }

  async function handleSendAlert(studentId) {
    if (!studentId || sendingMap[studentId]) return;

    setSendingMap((prev) => ({ ...prev, [studentId]: true }));
    setErrorMap((prev) => ({ ...prev, [studentId]: '' }));
    setSuccessMap((prev) => ({ ...prev, [studentId]: '' }));
    setBulkSuccess('');
    setBulkError('');

    try {
      const res = await sendAlert(studentId, { date: selectedDate, channel: 'WhatsApp' });
      const sentAt = (res && res.data && res.data.sentAt) || new Date().toISOString();

      setSuccessMap((prev) => ({ ...prev, [studentId]: MESSAGES.ATTENDANCE_ALERT_SENT }));
      setAbsentList((prev) =>
        prev.map((item) =>
          String(item.studentId || item._id) === String(studentId)
            ? { ...item, alertedToday: true, lastAlertDate: sentAt }
            : item
        )
      );
      setStats((prev) => ({
        ...prev,
        alertSentToday: (prev.alertSentToday || 0) + 1,
        pendingAlert: Math.max(0, (prev.pendingAlert || 0) - 1),
      }));
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        [studentId]: err.message || MESSAGES.NOTIFICATION_SEND_FAILED,
      }));
    } finally {
      setSendingMap((prev) => ({ ...prev, [studentId]: false }));
    }
  }

  async function handleBulkAlert() {
    if (isBulkSending || absentList.length === 0) return;

    setIsBulkSending(true);
    setBulkSuccess('');
    setBulkError('');

    try {
      const targetIds = absentList
        .filter((item) => !item.alertedToday)
        .slice(0, 50)
        .map((item) => item.studentId || item._id);

      if (targetIds.length === 0) {
        setBulkError(MESSAGES.ATTENDANCE_ALL_ALERTS_SENT);
        setIsBulkSending(false);
        return;
      }

      const res = await sendBulkAlert({
        date: selectedDate,
        className: selectedClass,
        studentIds: targetIds,
        channel: 'WhatsApp',
      });

      const sentCount = res && res.data ? res.data.sentCount : 0;
      const skippedCount = res && res.data ? res.data.skippedCount : 0;

      setBulkSuccess(
        `${sentCount} parent(s) notified via WhatsApp${
          skippedCount > 0 ? ` (${skippedCount} skipped)` : ''
        }`
      );

      await loadAbsentList({ date: selectedDate, className: selectedClass, search: searchTerm });
    } catch (err) {
      setBulkError(err.message || MESSAGES.NOTIFICATION_SEND_FAILED);
    } finally {
      setIsBulkSending(false);
    }
  }

  const pendingCount = absentList.filter((item) => !item.alertedToday).length;

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards - V2 Premium */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <ReportCard
          title="Total Absent"
          value={stats.totalAbsent}
          subtitle={selectedDate}
          tone="red"
          Icon={AlertCircleIcon}
        />
        <ReportCard
          title="Alert Sent Today"
          value={stats.alertSentToday}
          subtitle="WhatsApp alerts sent"
          tone="green"
          Icon={CheckCircleIcon}
        />
        <ReportCard
          title="Pending Alert"
          value={stats.pendingAlert}
          subtitle="Alerts pending"
          tone="amber"
          Icon={ClockIcon}
        />
        <ReportCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle={selectedClass || 'All active classes'}
          tone="primary"
          Icon={UsersIcon}
        />
      </section>

      {/* Filter + Bulk Action Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-3">
            <label htmlFor="absent-date" className={LABEL_CLASS}>
              Date
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="absent-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="absent-class" className={LABEL_CLASS}>
              Class Filter
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="absent-class"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className={INPUT_CLASS}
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

          <div className="md:col-span-4">
            <label htmlFor="absent-search" className={LABEL_CLASS}>
              Search Student
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="absent-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by student name or admission no..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="w-full h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-[44px] px-3 rounded-[10px] text-slate-600 hover:bg-slate-100 text-sm font-semibold cursor-pointer transition-colors"
            >
              Reset
            </button>
          </div>
        </form>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-100">
          <p className="text-sm text-slate-600">
            Showing <span className="font-semibold text-slate-900">{absentList.length}</span>{' '}
            absent students ({pendingCount} pending alert)
          </p>

          <button
            type="button"
            disabled={isBulkSending || pendingCount === 0}
            onClick={handleBulkAlert}
            className="w-full sm:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <BellIcon className="w-[18px] h-[18px]" />
            <span>
              {isBulkSending
                ? 'Sending Bulk Alerts...'
                : 'Send Bulk Alert (Max 50)'}
            </span>
          </button>
        </div>

        {bulkSuccess ? (
          <div
            className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm font-medium text-green-700"
            role="status"
          >
            {bulkSuccess}
          </div>
        ) : null}

        {bulkError ? (
          <div
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-600"
            role="alert"
          >
            {bulkError}
          </div>
        ) : null}
      </section>

      {/* Error State with Retry */}
      {listError ? (
        <div
          className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-bold text-red-800">{MESSAGES.LOAD_FAILED}</h3>
              <p className="text-sm text-red-600 mt-0.5">{listError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              loadAbsentList({ date: selectedDate, className: selectedClass, search: searchTerm })
            }
            className="h-[44px] px-4 rounded-[10px] bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* Loading State */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center text-sm text-slate-500">
          Loading absent students...
        </div>
      ) : null}

      {/* Empty State */}
      {!loading && !listError && absentList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <CheckCircleIcon className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No Absent Students Found</h3>
          <p className="text-sm text-slate-500 max-w-md">
            No absent student records found for {selectedDate}.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-1 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : null}

      {/* Absent Student Cards Grid */}
      {!loading && !listError && absentList.length > 0 ? (
        <>
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {absentList.map((item) => {
              const sid = String(item.studentId || item._id);
              return (
                <AbsentCard
                  key={sid}
                  item={item}
                  onSendAlert={handleSendAlert}
                  isSending={Boolean(sendingMap[sid])}
                  successMessage={successMap[sid] || ''}
                  errorMessage={errorMap[sid] || ''}
                />
              );
            })}
          </section>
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
            itemLabel="students"
          />
        </>
      ) : null}
    </div>
  );
}

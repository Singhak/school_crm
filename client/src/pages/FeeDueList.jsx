import React, { useCallback, useEffect, useState } from 'react';
import DueCard from '../components/DueCard';
import ReportCard from '../components/ReportCard';
import Pagination from '../components/Pagination';
import {
  AlertCircleIcon,
  BellIcon,
  CheckCircleIcon,
  FilterIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons';
import { getDueFees } from '../services/feeService';
import { sendBulkFeeReminder, sendFeeReminder } from '../services/notificationService';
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

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

export default function FeeDueList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [dueList, setDueList] = useState([]);
  const [stats, setStats] = useState({
    totalDue: 0,
    dueStudents: 0,
    paidStudents: 0,
    reminderSentToday: 0,
  });
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState('');

  const [sendingMap, setSendingMap] = useState({});
  const [successMap, setSuccessMap] = useState({});
  const [errorMap, setErrorMap] = useState({});

  const [isBulkSending, setIsBulkSending] = useState(false);
  const [bulkSuccess, setBulkSuccess] = useState('');
  const [bulkError, setBulkError] = useState('');

  const loadDueList = useCallback(async ({ search = '', className = '', page: p = 1, limit: l = 20 } = {}) => {
    setLoading(true);
    setListError('');
    try {
      const res = await getDueFees({ search, className, page: p, limit: l });
      const rows = Array.isArray(res.data) ? res.data : [];
      setDueList(rows);
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
      if (res.stats) {
        setStats(res.stats);
      } else {
        const computedTotalDue = rows.reduce((sum, r) => sum + (Number(r.dueAmount) || 0), 0);
        const computedSentToday = rows.filter((r) => r.remindedToday).length;
        setStats({
          totalDue: computedTotalDue,
          dueStudents: rows.length,
          paidStudents: 0,
          reminderSentToday: computedSentToday,
        });
      }
    } catch (err) {
      setListError(err.message || MESSAGES.SERVER_UNREACHABLE);
      setDueList([]);
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDueList({ search: appliedSearch, className: selectedClass, page, limit });
  }, [loadDueList, appliedSearch, selectedClass, page, limit]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchTerm);
  }

  function handleClassChange(e) {
    const nextClass = e.target.value;
    setSelectedClass(nextClass);
    setPage(1);
  }

  function handleResetFilters() {
    setSearchTerm('');
    setAppliedSearch('');
    setSelectedClass('');
    setPage(1);
  }

  async function handleSendReminder(studentId) {
    if (!studentId || sendingMap[studentId]) return;

    setSendingMap((prev) => ({ ...prev, [studentId]: true }));
    setErrorMap((prev) => ({ ...prev, [studentId]: '' }));
    setSuccessMap((prev) => ({ ...prev, [studentId]: '' }));
    setBulkSuccess('');
    setBulkError('');

    try {
      const res = await sendFeeReminder(studentId, { channel: 'WhatsApp' });
      const sentAt = (res && res.data && res.data.sentAt) || new Date().toISOString();

      setSuccessMap((prev) => ({ ...prev, [studentId]: MESSAGES.FEE_REMINDER_SENT }));
      setDueList((prev) =>
        prev.map((item) =>
          String(item.studentId || item._id) === String(studentId)
            ? { ...item, remindedToday: true, lastReminderDate: sentAt }
            : item
        )
      );
      setStats((prev) => ({
        ...prev,
        reminderSentToday: (prev.reminderSentToday || 0) + 1,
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

  async function handleBulkReminder() {
    if (isBulkSending || dueList.length === 0) return;

    setIsBulkSending(true);
    setBulkSuccess('');
    setBulkError('');

    try {
      const targetIds = dueList
        .filter((item) => !item.remindedToday)
        .slice(0, 50)
        .map((item) => item.studentId || item._id);

      if (targetIds.length === 0) {
        setBulkError('Reminders have already been sent to all due students today.');
        setIsBulkSending(false);
        return;
      }

      const res = await sendBulkFeeReminder({
        studentIds: targetIds,
        className: selectedClass,
        channel: 'WhatsApp',
      });

      const sentCount = res && res.data ? res.data.sentCount : 0;
      const reminders = (res && res.data && Array.isArray(res.data.reminders) && res.data.reminders) || [];
      const sentIdSet = new Set(reminders.map((r) => String(r.studentId)));

      setBulkSuccess(
        sentCount > 0
          ? `Reminder sent to ${sentCount} student(s).`
          : 'No new reminders were sent.'
      );

      if (sentIdSet.size > 0) {
        const nowIso = new Date().toISOString();
        setSuccessMap((prev) => {
          const next = { ...prev };
          sentIdSet.forEach((id) => {
            next[id] = MESSAGES.FEE_REMINDER_SENT;
          });
          return next;
        });
        setDueList((prev) =>
          prev.map((item) => {
            const id = String(item.studentId || item._id);
            return sentIdSet.has(id)
              ? { ...item, remindedToday: true, lastReminderDate: nowIso }
              : item;
          })
        );
        setStats((prev) => ({
          ...prev,
          reminderSentToday: (prev.reminderSentToday || 0) + sentCount,
        }));
      }
    } catch (err) {
      setBulkError(err.message || MESSAGES.NOTIFICATION_SEND_FAILED);
    } finally {
      setIsBulkSending(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Fee Due List &amp; Reminders</h2>
          <p className="text-sm text-slate-500 mt-1">
            List of students with pending dues and WhatsApp fee reminders
          </p>
        </div>

        <button
          type="button"
          disabled={isBulkSending || loading || dueList.length === 0}
          onClick={handleBulkReminder}
          className="w-full md:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <BellIcon className="w-[18px] h-[18px]" />
          <span>{isBulkSending ? 'Sending Bulk Reminders...' : 'Send Bulk Reminder (Max 50)'}</span>
        </button>
      </div>

      {/* 4 Stats Cards - V2 Premium */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <ReportCard
          title="Total Due"
          value={formatCurrency(stats.totalDue)}
          subtitle="Total pending school fees"
          badge="Due"
          tone="amber"
          Icon={WalletIcon}
        />
        <ReportCard
          title="Due Students"
          value={String(stats.dueStudents || 0)}
          subtitle="Fee payment pending"
          badge="Pending"
          tone="red"
          Icon={UsersIcon}
        />
        <ReportCard
          title="Paid Students"
          value={String(stats.paidStudents || 0)}
          subtitle="Full fees paid"
          badge="Paid"
          tone="green"
          Icon={CheckCircleIcon}
        />
        <ReportCard
          title="Reminder Sent Today"
          value={String(stats.reminderSentToday || 0)}
          subtitle="WhatsApp reminders today"
          badge="Today"
          tone="primary"
          Icon={BellIcon}
        />
      </div>

      {bulkSuccess ? (
        <div
          className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-600"
          role="status"
        >
          {bulkSuccess}
        </div>
      ) : null}

      {bulkError ? (
        <div
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
          role="alert"
        >
          {bulkError}
        </div>
      ) : null}

      {/* Search & Filter Card */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="due-search" className={LABEL_CLASS}>
              Search Student (Name / Admission No.)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <SearchIcon className="w-[18px] h-[18px]" />
              </span>
              <input
                id="due-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by student name or admission no..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="due-class-filter" className={LABEL_CLASS}>
              Class Filter
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <FilterIcon className="w-[18px] h-[18px]" />
              </span>
              <select
                id="due-class-filter"
                value={selectedClass}
                onChange={handleClassChange}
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
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="submit"
            className="w-full sm:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <SearchIcon className="w-[18px] h-[18px]" />
            <span>Search</span>
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className="w-full sm:w-auto h-[44px] px-4 rounded-[10px] text-slate-600 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
          >
            Reset
          </button>
        </div>
      </form>

      {listError ? (
        <div
          className="bg-red-50 rounded-2xl border border-red-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertCircleIcon className="w-[18px] h-[18px]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-600">{listError}</p>
              <p className="text-xs text-slate-500 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadDueList({ search: searchTerm, className: selectedClass })}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Retry</span>
          </button>
        </div>
      ) : loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-sm text-slate-500">
          Loading due list...
        </div>
      ) : dueList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <BellIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">No Due Students Found</h3>
            <p className="text-sm text-slate-500 mt-1">
              Try changing the filters or refreshing the list.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer mt-1"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Refresh List</span>
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {dueList.map((item) => {
              const id = String(item.studentId || item._id);
              return (
                <DueCard
                  key={id}
                  item={item}
                  onSendReminder={handleSendReminder}
                  isSending={Boolean(sendingMap[id])}
                  successMessage={successMap[id] || ''}
                  errorMessage={errorMap[id] || ''}
                />
              );
            })}
          </div>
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
      )}
    </section>
  );
}

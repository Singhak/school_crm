import React, { useCallback, useEffect, useRef, useState } from 'react';
import LeaveCard from '../components/LeaveCard';
import ReportCard from '../components/ReportCard';
import Pagination from '../components/Pagination';
import { MESSAGES } from '../constants/messages';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  FilterIcon,
  RefreshIcon,
  UsersIcon,
  XCircleIcon,
} from '../components/Icons';
import {
  applyLeave,
  approveLeave,
  getLeaves,
  rejectLeave,
} from '../services/attendanceService';
import { getStudents } from '../services/studentService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const INPUT_PLAIN_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function LeaveList() {
  const formStudentRef = useRef(null);

  const [students, setStudents] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  const [filterStudentId, setFilterStudentId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  const [formStudentId, setFormStudentId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState('');
  const [actionLoadingMap, setActionLoadingMap] = useState({});
  const [actionErrorMap, setActionErrorMap] = useState({});

  const loadStudents = useCallback(async () => {
    try {
      const res = await getStudents({ status: 'active' });
      const list = Array.isArray(res.data) ? res.data : [];
      setStudents(list);
    } catch {
      setStudents([]);
    }
  }, []);

  const loadLeaves = useCallback(async ({ studentId = '', status = '', page: p = 1, limit: l = 20 } = {}) => {
    setLoading(true);
    setListError('');
    try {
      const res = await getLeaves({ studentId, status, page: p, limit: l });
      const rows = Array.isArray(res.data) ? res.data : [];
      setLeaves(rows);
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
      if (res.stats) {
        setStats(res.stats);
      } else {
        setStats({
          total: rows.length,
          pending: rows.filter((l) => l.status === 'Pending').length,
          approved: rows.filter((l) => l.status === 'Approved').length,
          rejected: rows.filter((l) => l.status === 'Rejected').length,
        });
      }
    } catch (err) {
      setListError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
      setLeaves([]);
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    setPage(1);
  }, [filterStudentId, filterStatus]);

  useEffect(() => {
    loadLeaves({ studentId: filterStudentId, status: filterStatus, page, limit });
  }, [filterStudentId, filterStatus, page, limit, loadLeaves]);

  async function handleApplySubmit(e) {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const nextErrors = {};
    if (!formStudentId) {
      nextErrors.studentId = MESSAGES.SELECT_STUDENT_FIRST;
    }
    if (!fromDate) {
      nextErrors.fromDate = 'Please select a From date.';
    }
    if (!toDate) {
      nextErrors.toDate = 'Please select a To date.';
    }
    if (fromDate && toDate && fromDate > toDate) {
      nextErrors.toDate = MESSAGES.DATE_RANGE_INVALID;
    }
    if (!reason.trim()) {
      nextErrors.reason = 'Reason required for leave';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setFormError(Object.values(nextErrors)[0]);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await applyLeave({
        studentId: formStudentId,
        fromDate,
        toDate,
        reason: reason.trim(),
        appliedBy: 'Admin',
      });
      setFormSuccess('Leave application submitted (Pending).');
      setFromDate('');
      setToDate('');
      setReason('');
      await loadLeaves({ studentId: filterStudentId, status: filterStatus });
    } catch (err) {
      setFormError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApprove(leaveId) {
    setActionLoadingMap((prev) => ({ ...prev, [leaveId]: true }));
    setActionErrorMap((prev) => ({ ...prev, [leaveId]: '' }));
    try {
      await approveLeave(leaveId, { approvedBy: 'Admin' });
      await loadLeaves({ studentId: filterStudentId, status: filterStatus });
    } catch (err) {
      setActionErrorMap((prev) => ({
        ...prev,
        [leaveId]: err.message || MESSAGES.UPDATE_FAILED,
      }));
    } finally {
      setActionLoadingMap((prev) => ({ ...prev, [leaveId]: false }));
    }
  }

  async function handleReject(leaveId, rejectReason) {
    setActionLoadingMap((prev) => ({ ...prev, [leaveId]: true }));
    setActionErrorMap((prev) => ({ ...prev, [leaveId]: '' }));
    try {
      await rejectLeave(leaveId, { reason: rejectReason, approvedBy: 'Admin' });
      await loadLeaves({ studentId: filterStudentId, status: filterStatus });
    } catch (err) {
      setActionErrorMap((prev) => ({
        ...prev,
        [leaveId]: err.message || MESSAGES.UPDATE_FAILED,
      }));
    } finally {
      setActionLoadingMap((prev) => ({ ...prev, [leaveId]: false }));
    }
  }

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards - V2 Premium */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-label="Leave Stats">
        <ReportCard
          title="Total Leaves"
          value={stats.total}
          tone="primary"
          Icon={ClipboardListIcon}
        />
        <ReportCard
          title="Pending"
          value={stats.pending}
          tone="amber"
          Icon={ClockIcon}
        />
        <ReportCard
          title="Approved"
          value={stats.approved}
          tone="green"
          Icon={CheckCircleIcon}
        />
        <ReportCard
          title="Rejected"
          value={stats.rejected}
          tone="red"
          Icon={XCircleIcon}
        />
      </section>

      {/* Apply Leave Form Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Apply Leave</h2>

        <form onSubmit={handleApplySubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4" noValidate>
          <div>
            <label htmlFor="leave-student" className={LABEL_CLASS}>
              Student <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                ref={formStudentRef}
                id="leave-student"
                value={formStudentId}
                onChange={(e) => {
                  setFormStudentId(e.target.value);
                  if (fieldErrors.studentId) {
                    setFieldErrors((prev) => ({ ...prev, studentId: '' }));
                  }
                }}
                className={INPUT_CLASS}
              >
                <option value="">Select Student</option>
                {students.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.student_name} ({st.class_name}
                    {st.section ? ` - ${st.section}` : ''})
                  </option>
                ))}
              </select>
            </div>
            {fieldErrors.studentId ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.studentId}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="leave-reason" className={LABEL_CLASS}>
              Reason <span className="text-red-600">*</span>
            </label>
            <input
              id="leave-reason"
              type="text"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (fieldErrors.reason) {
                  setFieldErrors((prev) => ({ ...prev, reason: '' }));
                }
              }}
              placeholder="Enter reason for leave (e.g. Medical)"
              className={INPUT_PLAIN_CLASS}
            />
            {fieldErrors.reason ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.reason}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="leave-from-date" className={LABEL_CLASS}>
              From Date <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="leave-from-date"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  if (fieldErrors.fromDate) {
                    setFieldErrors((prev) => ({ ...prev, fromDate: '' }));
                  }
                }}
                className={INPUT_CLASS}
              />
            </div>
            {fieldErrors.fromDate ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.fromDate}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="leave-to-date" className={LABEL_CLASS}>
              To Date <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="leave-to-date"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  if (fieldErrors.toDate) {
                    setFieldErrors((prev) => ({ ...prev, toDate: '' }));
                  }
                }}
                className={INPUT_CLASS}
              />
            </div>
            {fieldErrors.toDate ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.toDate}
              </p>
            ) : null}
          </div>

          <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <div>
              {formError ? (
                <p className="text-sm font-medium text-red-600" role="alert">
                  {formError}
                </p>
              ) : null}
              {formSuccess ? (
                <p className="text-sm font-medium text-green-600" role="status">
                  {formSuccess}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Applying...' : 'Apply Leave'}
            </button>
          </div>
        </form>
      </section>

      {/* Filter Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="filter-leave-student" className={LABEL_CLASS}>
              Filter by Student
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-leave-student"
                value={filterStudentId}
                onChange={(e) => setFilterStudentId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All Students</option>
                {students.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.student_name} ({st.class_name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="filter-leave-status" className={LABEL_CLASS}>
              Filter by Status
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-leave-status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setFilterStudentId('');
                setFilterStatus('');
              }}
              className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-sm font-semibold cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Error State with Retry */}
      {listError ? (
        <section
          className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">{listError}</p>
              <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadLeaves({ studentId: filterStudentId, status: filterStatus })}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </section>
      ) : null}

      {/* Leave Cards List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center text-sm text-slate-500">
          Loading leave requests...
        </div>
      ) : !listError && leaves.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Leave Applications Found</h3>
          <p className="text-sm text-slate-500">
            Fill out the form above to apply for leave.
          </p>
          <button
            type="button"
            onClick={() => formStudentRef.current && formStudentRef.current.focus()}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            Apply Leave
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {leaves.map((leave) => (
              <LeaveCard
                key={leave._id}
                leave={leave}
                onApprove={handleApprove}
                onReject={handleReject}
                isActionLoading={Boolean(actionLoadingMap[leave._id])}
                actionError={actionErrorMap[leave._id] || ''}
              />
            ))}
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
            itemLabel="leaves"
          />
        </>
      )}
    </div>
  );
}

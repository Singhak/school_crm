import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReportCard from '../components/ReportCard';
import TeacherLeaveCard from '../components/TeacherLeaveCard';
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
  applyTeacherLeave,
  approveTeacherLeave,
  getTeacher,
  getTeacherLeaves,
  getTeachers,
  rejectTeacherLeave,
} from '../services/teacherService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const INPUT_PLAIN_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function getCurrentUserRoles() {
  try {
    const raw = window.localStorage.getItem('user');
    const u = raw ? JSON.parse(raw) : null;
    if (!u) return [];
    const primary = u.role ? String(u.role).toLowerCase() : '';
    const extras = Array.isArray(u.extraRoles)
      ? u.extraRoles.map((r) => String(r).toLowerCase()).filter(Boolean)
      : [];
    return [primary, ...extras].filter(Boolean);
  } catch {
    return [];
  }
}

export default function TeacherLeave({ selfTeacher = null, isSelfMode = false } = {}) {
  const formTeacherRef = useRef(null);
  const userRoles = getCurrentUserRoles();
  const canApproveLeaves = !isSelfMode && (userRoles.includes('principal') || userRoles.includes('admin'));
  const teacherSelfOnly = isSelfMode || (userRoles.includes('teacher') && !canApproveLeaves);

  const [teachers, setTeachers] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  const [filterTeacherId, setFilterTeacherId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  const [formTeacherId, setFormTeacherId] = useState('');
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

  const loadTeachers = useCallback(async () => {
    if (teacherSelfOnly) {
      if (selfTeacher && selfTeacher._id) {
        setTeachers([selfTeacher]);
        setFormTeacherId(selfTeacher._id);
        return;
      }
      try {
        const res = await getTeacher('me');
        const me = res && res.data ? res.data : null;
        setTeachers(me ? [me] : []);
        if (me && me._id) setFormTeacherId(me._id);
      } catch {
        setTeachers([]);
      }
      return;
    }
    try {
      const res = await getTeachers({ status: 'Active' });
      const list = Array.isArray(res.data) ? res.data : [];
      setTeachers(list);
    } catch {
      setTeachers([]);
    }
  }, [teacherSelfOnly, selfTeacher]);

  const loadLeaves = useCallback(async ({ teacherId = '', status = '', page: p = 1, limit: l = 20 } = {}) => {
    setLoading(true);
    setListError('');
    try {
      const res = await getTeacherLeaves({ teacherId, status, page: p, limit: l });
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
    loadTeachers();
  }, [loadTeachers]);

  useEffect(() => {
    setPage(1);
  }, [filterTeacherId, filterStatus]);

  useEffect(() => {
    loadLeaves({ teacherId: filterTeacherId, status: filterStatus, page, limit });
  }, [filterTeacherId, filterStatus, page, limit, loadLeaves]);

  async function handleApplySubmit(e) {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const nextErrors = {};
    if (!formTeacherId) {
      nextErrors.teacherId = 'Please select a teacher.';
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
      await applyTeacherLeave({
        teacherId: formTeacherId,
        fromDate,
        toDate,
        reason: reason.trim(),
        appliedBy: 'Admin',
      });
      setFormSuccess('Leave application submitted (Pending).');
      setFromDate('');
      setToDate('');
      setReason('');
      await loadLeaves({ teacherId: filterTeacherId, status: filterStatus });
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
      await approveTeacherLeave(leaveId, { approvedBy: 'Admin' });
      await loadLeaves({ teacherId: filterTeacherId, status: filterStatus });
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
      await rejectTeacherLeave(leaveId, { reason: rejectReason, approvedBy: 'Admin' });
      await loadLeaves({ teacherId: filterTeacherId, status: filterStatus });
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
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-label="Teacher Leave Stats">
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
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Apply Teacher Leave</h2>

        <form onSubmit={handleApplySubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4" noValidate>
          <div>
            <label htmlFor="teacher-leave-teacher" className={LABEL_CLASS}>
              Teacher <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                ref={formTeacherRef}
                id="teacher-leave-teacher"
                value={formTeacherId}
                onChange={(e) => {
                  setFormTeacherId(e.target.value);
                  if (fieldErrors.teacherId) {
                    setFieldErrors((prev) => ({ ...prev, teacherId: '' }));
                  }
                }}
                className={INPUT_CLASS}
              >
                <option value="">Select Teacher</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                    {Array.isArray(t.subjects) && t.subjects.length > 0 ? ` (${t.subjects.join(', ')})` : ''}
                  </option>
                ))}
              </select>
            </div>
            {fieldErrors.teacherId ? (
              <p className="text-xs text-red-600 mt-1" role="alert">
                {fieldErrors.teacherId}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="teacher-leave-reason" className={LABEL_CLASS}>
              Reason <span className="text-red-600">*</span>
            </label>
            <input
              id="teacher-leave-reason"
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
            <label htmlFor="teacher-leave-from-date" className={LABEL_CLASS}>
              From Date <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="teacher-leave-from-date"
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
            <label htmlFor="teacher-leave-to-date" className={LABEL_CLASS}>
              To Date <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="teacher-leave-to-date"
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
            <label htmlFor="filter-teacher-leave-teacher" className={LABEL_CLASS}>
              Filter by Teacher
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-teacher-leave-teacher"
                value={filterTeacherId}
                onChange={(e) => setFilterTeacherId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All Teachers</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="filter-teacher-leave-status" className={LABEL_CLASS}>
              Filter by Status
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="filter-teacher-leave-status"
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
                setFilterTeacherId('');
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
            onClick={() => loadLeaves({ teacherId: filterTeacherId, status: filterStatus })}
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
          Loading teacher leave requests...
        </div>
      ) : !listError && leaves.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Teacher Leave Applications Found</h3>
          <p className="text-sm text-slate-500">
            Fill out the form above to apply for leave.
          </p>
          <button
            type="button"
            onClick={() => formTeacherRef.current && formTeacherRef.current.focus()}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            Apply Teacher Leave
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {leaves.map((leave) => (
              <TeacherLeaveCard
                key={leave._id}
                leave={leave}
                onApprove={handleApprove}
                onReject={handleReject}
                canApprove={canApproveLeaves}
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

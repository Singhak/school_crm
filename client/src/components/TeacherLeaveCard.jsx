import React, { useState } from 'react';
import { CalendarIcon, CheckCircleIcon, XCircleIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

function formatDate(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function getStatusBadgeClass(status) {
  if (status === 'Approved') return 'bg-green-100 text-green-800';
  if (status === 'Rejected') return 'bg-red-100 text-red-800';
  return 'bg-amber-100 text-amber-800';
}

export default function TeacherLeaveCard({
  leave,
  onApprove,
  onReject,
  canApprove = true,
  isActionLoading = false,
  actionError = '',
}) {
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectValidationError, setRejectValidationError] = useState('');

  const teacher = leave.teacherId && typeof leave.teacherId === 'object' ? leave.teacherId : {};
  const teacherName = teacher.name || leave.teacherName || 'Teacher';
  const subjects = Array.isArray(teacher.subjects) && teacher.subjects.length > 0
    ? teacher.subjects.join(', ')
    : '';
  const mobile = teacher.mobile || '';
  const isPending = leave.status === 'Pending';

  function handleRejectSubmit(e) {
    e.preventDefault();
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectValidationError(MESSAGES.REJECT_REASON_REQUIRED);
      return;
    }
    setRejectValidationError('');
    if (onReject) {
      onReject(leave._id, trimmed);
    }
  }

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-4"
      data-testid="teacher-leave-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{teacherName}</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            {subjects ? `Subjects: ${subjects}` : 'Teacher'}
            {mobile ? ` | ${mobile}` : ''}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Applied By: <span className="font-medium text-slate-700">{leave.appliedBy || 'Teacher'}</span>
          </p>
        </div>

        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${getStatusBadgeClass(
            leave.status
          )}`}
        >
          {leave.status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-slate-500 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">From Date</p>
            <p className="font-semibold text-slate-900">{formatDate(leave.fromDate)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-slate-500 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">To Date</p>
            <p className="font-semibold text-slate-900">{formatDate(leave.toDate)}</p>
          </div>
        </div>
      </div>

      <div className="text-sm">
        <p className="text-xs font-medium text-slate-500 mb-0.5">Reason</p>
        <p className="text-slate-700">{leave.reason}</p>
        {leave.status === 'Rejected' && leave.rejectReason ? (
          <p className="text-xs text-red-600 mt-1.5">
            Reject Reason: <span className="font-medium">{leave.rejectReason}</span>
          </p>
        ) : null}
        {leave.status !== 'Pending' && leave.approvedBy ? (
          <p className="text-xs text-slate-500 mt-1">
            {leave.status} By: <span className="font-medium text-slate-700">{leave.approvedBy}</span>
          </p>
        ) : null}
      </div>

      {isPending && canApprove ? (
        <div className="pt-2 border-t border-slate-100 space-y-3">
          {!showRejectBox ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => onApprove && onApprove(leave._id)}
                className="flex-1 h-[44px] px-4 rounded-[10px] bg-green-600 hover:bg-green-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <CheckCircleIcon className="w-[18px] h-[18px]" />
                <span>{isActionLoading ? 'Updating...' : 'Approve'}</span>
              </button>

              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => {
                  setShowRejectBox(true);
                  setRejectValidationError('');
                }}
                className="flex-1 h-[44px] px-4 rounded-[10px] border border-red-600 bg-white hover:bg-red-50 text-red-600 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <XCircleIcon className="w-[18px] h-[18px]" />
                <span>Reject</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleRejectSubmit} className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Reject Reason <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectValidationError) setRejectValidationError('');
                }}
                placeholder={MESSAGES.REJECT_REASON_PLACEHOLDER}
                className="w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
              {rejectValidationError ? (
                <p className="text-xs text-red-600" role="alert">
                  {rejectValidationError}
                </p>
              ) : null}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isActionLoading}
                  className="flex-1 h-[44px] px-4 rounded-[10px] border border-red-600 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {isActionLoading ? 'Rejecting...' : 'Confirm Reject'}
                </button>
                <button
                  type="button"
                  disabled={isActionLoading}
                  onClick={() => {
                    setShowRejectBox(false);
                    setRejectReason('');
                    setRejectValidationError('');
                  }}
                  className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      ) : null}

      {actionError ? (
        <p className="text-xs font-medium text-red-600" role="alert">
          {actionError}
        </p>
      ) : null}
    </article>
  );
}

import React from 'react';
import { BellIcon, CalendarIcon, UsersIcon } from './Icons';

function formatDate(dateValue) {
  if (!dateValue) return '-';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function NoticeCard({
  notice,
  onViewDetail,
  onToggleStatus,
  onCorrect,
  onNotify,
  onViewHistory,
  isNotified = false,
  updatingId = '',
}) {
  if (!notice) return null;

  const isImportant = notice.priority === 'Important';
  const isInactive = notice.status === 'Inactive';
  const isCorrection = notice.type === 'correction';
  const isUpdating = updatingId === notice._id;

  const cardBorderClass = isImportant
    ? 'border-2 border-red-500'
    : 'border border-slate-200 hover:border-blue-200';

  return (
    <article
      className={`bg-white rounded-2xl ${cardBorderClass} shadow-sm hover:shadow-md transition-all duration-200 p-5 ${
        isInactive ? 'opacity-75' : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {isImportant ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-700 px-3 py-1 text-xs font-semibold">
                <BellIcon className="w-3.5 h-3.5" />
                Important
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-xs font-semibold">
                Normal
              </span>
            )}

            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                isInactive
                  ? 'bg-slate-100 text-slate-600'
                  : 'bg-green-100 text-green-800'
              }`}
            >
              {notice.status || 'Active'}
            </span>

            {isCorrection ? (
              <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold">
                Corrected
              </span>
            ) : null}
          </div>

          <h3 className="text-base font-bold text-slate-900 break-words">
            {notice.title}
          </h3>
          <p className="text-sm text-slate-700 mt-1.5 whitespace-pre-line line-clamp-3">
            {notice.message}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <UsersIcon className="w-3.5 h-3.5 text-slate-500" />
              Class: <strong className="font-semibold text-slate-700">{notice.className || 'All'}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-slate-500" />
              Date: <strong className="font-semibold text-slate-700">{formatDate(notice.publishDate)}</strong>
            </span>
            <span>
              Created By: <strong className="font-semibold text-slate-700">{notice.createdBy || 'Admin'}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
          {onCorrect ? (
            <button
              type="button"
              onClick={() => onCorrect(notice)}
              data-testid="notice-correction-btn"
              className="h-[44px] px-4 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-sm font-semibold text-white cursor-pointer transition-colors w-full sm:w-auto"
            >
              Correction
            </button>
          ) : null}
          {onNotify ? (
            <button
              type="button"
              disabled={isNotified}
              onClick={() => onNotify(notice)}
              data-testid="notice-notify-btn"
              className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-sm font-semibold text-white cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
            >
              {isNotified ? 'Notify kar diya' : 'Notify'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onViewDetail && onViewDetail(notice)}
            className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors w-full sm:w-auto"
          >
            View Detail
          </button>
          {onViewHistory ? (
            <button
              type="button"
              onClick={() => onViewHistory(notice)}
              className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors w-full sm:w-auto"
            >
              Ledger
            </button>
          ) : null}
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onToggleStatus && onToggleStatus(notice)}
            className={`h-[44px] px-4 rounded-[10px] border text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 w-full sm:w-auto ${
              isInactive
                ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
            }`}
          >
            {isUpdating ? 'Updating...' : isInactive ? 'Activate' : 'Inactive'}
          </button>
        </div>
      </div>
    </article>
  );
}

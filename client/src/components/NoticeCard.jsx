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
    ? 'border border-red-200 dark:border-red-500/35 border-l-4 border-l-red-500 dark:border-l-red-500'
    : 'border border-slate-200 hover:border-blue-200 dark:hover:border-slate-600';

  const secondaryBtnClass =
    'h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors flex-1 sm:flex-initial text-center';

  return (
    <article
      className={`bg-white rounded-2xl ${cardBorderClass} shadow-sm hover:shadow-md transition-all duration-200 p-5 ${
        isInactive ? 'opacity-75' : ''
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {isImportant ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-700 px-2.5 py-0.5 text-xs font-semibold">
                <BellIcon className="w-3.5 h-3.5" />
                Important
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-xs font-semibold">
                Normal
              </span>
            )}

            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isInactive
                  ? 'bg-slate-100 text-slate-600'
                  : 'bg-green-100 text-green-800'
              }`}
            >
              {notice.status || 'Active'}
            </span>

            {isCorrection ? (
              <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-xs font-semibold">
                Corrected
              </span>
            ) : null}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
            {formatDate(notice.publishDate)}
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 break-words">
          {notice.title}
        </h3>
        <p className="text-sm text-slate-700 mt-1 whitespace-pre-line line-clamp-3 leading-relaxed">
          {notice.message}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <UsersIcon className="w-3.5 h-3.5 text-slate-400" />
            Class: <strong className="font-semibold text-slate-700">{notice.className || 'All'}</strong>
          </span>
          <span>
            Created By: <strong className="font-semibold text-slate-700">{notice.createdBy || 'Admin'}</strong>
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-3.5 mt-4 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onViewDetail && onViewDetail(notice)}
            className={secondaryBtnClass}
          >
            View Detail
          </button>
          {onViewHistory ? (
            <button
              type="button"
              onClick={() => onViewHistory(notice)}
              className={secondaryBtnClass}
            >
              Ledger
            </button>
          ) : null}
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onToggleStatus && onToggleStatus(notice)}
            className={`h-9 px-3.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 flex-1 sm:flex-initial text-center ${
              isInactive
                ? 'border-blue-200 dark:border-blue-500/30 bg-blue-50 text-blue-700 hover:bg-blue-100'
                : 'border-amber-200 dark:border-amber-500/30 bg-amber-50 text-amber-700 hover:bg-amber-100'
            }`}
          >
            {isUpdating ? 'Updating...' : isInactive ? 'Activate' : 'Inactive'}
          </button>
        </div>

        {(onCorrect || onNotify) ? (
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {onCorrect ? (
              <button
                type="button"
                onClick={() => onCorrect(notice)}
                data-testid="notice-correction-btn"
                className="h-9 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-xs font-semibold text-white cursor-pointer transition-colors flex-1 sm:flex-initial text-center"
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
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-xs font-semibold text-white cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-initial text-center"
              >
                {isNotified ? 'Notify kar diya' : 'Notify'}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

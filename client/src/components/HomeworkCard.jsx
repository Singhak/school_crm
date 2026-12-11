import React from 'react';
import { CalendarIcon, ClipboardListIcon, UsersIcon } from './Icons';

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

function isPastDue(dateValue) {
  if (!dateValue) return false;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const startOfTodayUTC = new Date(`${todayStr}T00:00:00.000Z`);
  return d.getTime() < startOfTodayUTC.getTime();
}

export default function HomeworkCard({
  homework,
  onViewDetail,
  onToggleStatus,
  onCorrect,
  onNotify,
  onViewHistory,
  isNotified = false,
  updatingId = '',
}) {
  if (!homework) return null;

  const isInactive = homework.status === 'Inactive';
  const isCorrection = homework.type === 'correction';
  const isOverdue =
    !isInactive &&
    (Boolean(homework.isOverdue) ||
      homework.displayStatus === 'Overdue' ||
      isPastDue(homework.dueDate));
  const isUpdating = updatingId === homework._id;

  const cardBorderClass = isOverdue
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
            <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-xs font-semibold">
              {homework.subject}
            </span>

            {isInactive ? (
              <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 px-2.5 py-0.5 text-xs font-semibold">
                Inactive
              </span>
            ) : isOverdue ? (
              <span className="inline-flex items-center rounded-full bg-red-100 text-red-700 px-2.5 py-0.5 text-xs font-semibold">
                Overdue
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-xs font-semibold">
                Pending
              </span>
            )}

            {isCorrection ? (
              <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-xs font-semibold">
                Corrected
              </span>
            ) : null}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs ${
              isOverdue ? 'text-red-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <CalendarIcon
              className={`w-3.5 h-3.5 ${isOverdue ? 'text-red-600' : 'text-slate-400'}`}
            />
            Due: {formatDate(homework.dueDate)}
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 break-words">
          {homework.title}
        </h3>
        <p className="text-sm text-slate-700 mt-1 whitespace-pre-line line-clamp-2 leading-relaxed">
          {homework.description}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <UsersIcon className="w-3.5 h-3.5 text-slate-400" />
            Class: <strong className="font-semibold text-slate-700">{homework.className}</strong>
          </span>
          <span>
            Assigned By:{' '}
            <strong className="font-semibold text-slate-700">
              {homework.assignedBy || 'Teacher'}
            </strong>
          </span>
          {homework.attachmentLink ? (
            <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
              <ClipboardListIcon className="w-3.5 h-3.5" />
              Link attached
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-3.5 mt-4 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onViewDetail && onViewDetail(homework)}
            className={secondaryBtnClass}
          >
            View Detail
          </button>
          {onViewHistory ? (
            <button
              type="button"
              onClick={() => onViewHistory(homework)}
              className={secondaryBtnClass}
            >
              Ledger
            </button>
          ) : null}
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onToggleStatus && onToggleStatus(homework)}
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
                onClick={() => onCorrect(homework)}
                data-testid="homework-correction-btn"
                className="h-9 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-xs font-semibold text-white cursor-pointer transition-colors flex-1 sm:flex-initial text-center"
              >
                Correction
              </button>
            ) : null}
            {onNotify ? (
              <button
                type="button"
                disabled={isNotified}
                onClick={() => onNotify(homework)}
                data-testid="homework-notify-btn"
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

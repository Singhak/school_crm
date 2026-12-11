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
    ? 'border-2 border-red-400 hover:border-red-500'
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
            <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-xs font-semibold">
              {homework.subject}
            </span>

            {isInactive ? (
              <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-semibold">
                Inactive
              </span>
            ) : isOverdue ? (
              <span className="inline-flex items-center rounded-full bg-red-100 text-red-700 px-3 py-1 text-xs font-semibold">
                Overdue
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold">
                Pending
              </span>
            )}

            {isCorrection ? (
              <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold">
                Corrected
              </span>
            ) : null}
          </div>

          <h3 className="text-base font-bold text-slate-900 break-words">
            {homework.title}
          </h3>
          <p className="text-sm text-slate-700 mt-1.5 whitespace-pre-line line-clamp-2">
            {homework.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <UsersIcon className="w-3.5 h-3.5 text-slate-500" />
              Class: <strong className="font-semibold text-slate-700">{homework.className}</strong>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 ${
                isOverdue ? 'text-red-600 font-semibold' : ''
              }`}
            >
              <CalendarIcon
                className={`w-3.5 h-3.5 ${isOverdue ? 'text-red-600' : 'text-slate-500'}`}
              />
              Due Date:{' '}
              <strong className={`font-semibold ${isOverdue ? 'text-red-600' : 'text-slate-700'}`}>
                {formatDate(homework.dueDate)}
              </strong>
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

        <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
          {onCorrect ? (
            <button
              type="button"
              onClick={() => onCorrect(homework)}
              data-testid="homework-correction-btn"
              className="h-[44px] px-4 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-sm font-semibold text-white cursor-pointer transition-colors w-full sm:w-auto"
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
              className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-sm font-semibold text-white cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
            >
              {isNotified ? 'Notify kar diya' : 'Notify'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onViewDetail && onViewDetail(homework)}
            className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors w-full sm:w-auto"
          >
            View Detail
          </button>
          {onViewHistory ? (
            <button
              type="button"
              onClick={() => onViewHistory(homework)}
              className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors w-full sm:w-auto"
            >
              Ledger
            </button>
          ) : null}
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onToggleStatus && onToggleStatus(homework)}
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

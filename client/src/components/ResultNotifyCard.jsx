import React from 'react';
import { BellIcon, CheckCircleIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

function formatNotifyDate(dateValue) {
  if (!dateValue) return MESSAGES.NOT_SENT_YET;
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) return MESSAGES.NOT_SENT_YET;
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ResultNotifyCard({
  student,
  isNotified = false,
  lastNotificationDate = null,
  isSending = false,
  errorMessage = '',
  onNotify,
}) {
  const isFail = student.result === 'Fail';

  return (
    <article className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 leading-snug">
              {student.studentName || 'Student'}
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              {student.className || '—'}
              {student.section ? ` (${student.section})` : ''}
              {student.rollNo ? ` • Roll #${student.rollNo}` : ''}
            </p>
          </div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
              isFail ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
            }`}
          >
            {student.result || 'Pass'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-sm">
          <div>
            <p className="text-xs text-slate-500">Parent / Mobile</p>
            <p className="font-medium text-slate-800 truncate">
              {student.parentName || 'Parent'}
            </p>
            <p className="text-xs text-slate-500">{student.mobile || MESSAGES.RESULT_NO_MOBILE}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Result Summary</p>
            <p className="font-semibold text-slate-900">
              {student.totalObtained}/{student.totalMarks} ({student.percentage}%)
            </p>
            <p className="text-xs text-slate-500">Grade: {student.grade}</p>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500">Last Notification:</span>
          <span className={`font-medium ${isNotified ? 'text-green-600' : 'text-slate-600'}`}>
            {formatNotifyDate(lastNotificationDate)}
          </span>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => typeof onNotify === 'function' && onNotify(student)}
          disabled={isNotified || isSending}
          className={`w-full h-[44px] px-4 rounded-[10px] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            isNotified
              ? 'bg-green-100 text-green-800 border border-green-200 cursor-not-allowed opacity-80'
              : isSending
                ? 'bg-blue-700 text-white opacity-60 cursor-wait'
                : 'bg-blue-700 hover:bg-blue-800 text-white cursor-pointer'
          }`}
        >
          {isNotified ? (
            <>
              <CheckCircleIcon className="w-4 h-4" />
              <span>Notified</span>
            </>
          ) : (
            <>
              <BellIcon className="w-4 h-4" />
              <span>{isSending ? MESSAGES.BTN_SENDING : MESSAGES.BTN_NOTIFY}</span>
            </>
          )}
        </button>

        {errorMessage ? (
          <p className="text-xs text-red-600 mt-1.5 font-medium">{errorMessage}</p>
        ) : null}
      </div>
    </article>
  );
}

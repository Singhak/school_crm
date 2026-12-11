import React from 'react';
import { BellIcon, CalendarIcon, CheckCircleIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

function formatDate(dateVal) {
  if (!dateVal) return MESSAGES.NOT_SENT_YET;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return MESSAGES.NOT_SENT_YET;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function AbsentCard({
  item,
  onSendAlert,
  isSending = false,
  successMessage = '',
  errorMessage = '',
}) {
  const studentId = item.studentId || item._id;
  const isAlerted = Boolean(item.alertedToday) || Boolean(successMessage);
  const isDisabled = isSending || isAlerted;

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-4"
      data-testid="absent-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{item.student_name}</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Class: {item.class_name}
            {item.section ? ` - ${item.section}` : ''}
            {item.admission_no ? ` | ${item.admission_no}` : ''}
          </p>
          <p className="text-sm text-slate-500 mt-0.5">
            Parent: {item.parent_name || '-'} | Mobile: {item.mobile || '-'}
          </p>
        </div>

        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
            isAlerted ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}
        >
          {isAlerted ? 'Alert Sent' : 'Absent'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-slate-500 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">Absent Date</p>
            <p className="font-semibold text-slate-900">{formatDate(item.date)}</p>
          </div>
        </div>
        <div>
          <p className="text-xs text-slate-500">Last Alert Date</p>
          <p className="font-semibold text-slate-700">{formatDate(item.lastAlertDate)}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
        <span className="text-xs text-slate-500">
          Channel: <span className="font-medium text-slate-700">WhatsApp</span>
        </span>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onSendAlert && onSendAlert(studentId)}
          className={`w-full sm:w-auto h-[44px] px-4 rounded-[10px] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors ${
            isAlerted
              ? 'bg-green-600 opacity-75'
              : 'bg-blue-700 hover:bg-blue-800 disabled:opacity-50'
          }`}
        >
          {isAlerted ? (
            <CheckCircleIcon className="w-[18px] h-[18px]" />
          ) : (
            <BellIcon className="w-[18px] h-[18px]" />
          )}
          <span>
            {isSending
              ? MESSAGES.BTN_SENDING
              : isAlerted
                ? MESSAGES.ATTENDANCE_ALERT_SENT
                : MESSAGES.ATTENDANCE_SEND_ALERT}
          </span>
        </button>
      </div>

      {successMessage ? (
        <p className="text-xs font-medium text-green-600" role="status">
          {successMessage}
        </p>
      ) : null}

      {errorMessage ? (
        <p className="text-xs font-medium text-red-600" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </article>
  );
}

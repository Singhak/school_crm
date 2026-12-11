import React from 'react';
import { BellIcon, CheckCircleIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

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

export default function DueCard({
  item,
  onSendReminder,
  isSending = false,
  successMessage = '',
  errorMessage = '',
}) {
  const studentId = item.studentId || item._id;
  const isReminded = Boolean(item.remindedToday) || Boolean(successMessage);
  const isDisabled = isSending || isReminded;

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-4"
      data-testid="due-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{item.student_name}</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Class: {item.class_name}
            {item.section ? ` - ${item.section}` : ''}
            {item.admission_no ? ` | ${item.admission_no}` : ''}
          </p>
          <p className="text-sm text-slate-500 mt-0.5">Mobile: {item.mobile || '-'}</p>
        </div>

        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 whitespace-nowrap">
          Due: {formatCurrency(item.dueAmount)}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm">
        <div>
          <p className="text-xs text-slate-500">Total Fee</p>
          <p className="font-semibold text-slate-900">{formatCurrency(item.totalFee)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Paid</p>
          <p className="font-semibold text-slate-700">{formatCurrency(item.paidAmount)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Due</p>
          <p className="font-semibold text-red-600">{formatCurrency(item.dueAmount)}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
        <p className="text-xs text-slate-500">
          Last Reminder:{' '}
          <span className="font-medium text-slate-700">{formatDate(item.lastReminderDate)}</span>
        </p>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onSendReminder && onSendReminder(studentId)}
          className="w-full sm:w-auto h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isReminded ? (
            <CheckCircleIcon className="w-[18px] h-[18px]" />
          ) : (
            <BellIcon className="w-[18px] h-[18px]" />
          )}
          <span>
            {isSending
              ? MESSAGES.BTN_SENDING
              : isReminded
                ? MESSAGES.FEE_REMINDER_SENT
                : MESSAGES.FEE_SEND_REMINDER}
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

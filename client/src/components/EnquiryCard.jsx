import React from 'react';

const TERMINAL_STATUSES = ['admitted', 'lost', 'rejected', 'not_interested'];

const STATUS_LABELS = {
  new: 'New',
  followup: 'Follow-up',
  visited: 'Visited',
  admitted: 'Admitted',
  lost: 'Rejected',
  rejected: 'Rejected',
  not_interested: 'Rejected',
};

const STATUS_CLASSES = {
  new: 'bg-blue-100 text-blue-800',
  followup: 'bg-amber-100 text-amber-800',
  visited: 'bg-amber-100 text-amber-800',
  admitted: 'bg-green-100 text-green-800',
  lost: 'bg-red-100 text-red-800',
  rejected: 'bg-red-100 text-red-800',
  not_interested: 'bg-red-100 text-red-800',
};

function formatDate(value) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toISOString().slice(0, 10);
}

export function isEnquiryOverdue(enquiry) {
  const dateVal = enquiry.followup_date || enquiry.next_followup_date;
  if (!dateVal) return false;
  if (TERMINAL_STATUSES.includes(String(enquiry.status || '').toLowerCase())) {
    return false;
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const startOfToday = new Date(`${y}-${m}-${d}T00:00:00.000Z`);
  return new Date(dateVal) < startOfToday;
}

export default function EnquiryCard({ enquiry, onFollowupClick, onConvertClick }) {
  const overdue = isEnquiryOverdue(enquiry);
  const statusKey = String(enquiry.status || 'new').toLowerCase();
  const statusLabel = STATUS_LABELS[statusKey] || enquiry.status;
  const badgeClass = STATUS_CLASSES[statusKey] || 'bg-slate-100 text-slate-700';
  const followupDate = enquiry.next_followup_date || enquiry.followup_date;
  const isAdmitted = statusKey === 'admitted';

  return (
    <article
      className={`rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between gap-3 ${
        overdue
          ? 'border-red-600 bg-red-50'
          : 'border-slate-200 bg-white hover:border-blue-200'
      }`}
      data-testid="enquiry-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{enquiry.student_name}</h3>
          <p className="text-sm text-slate-500 mt-0.5">Class: {enquiry.class_seeking}</p>
        </div>
        <span
          className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${badgeClass}`}
        >
          {statusLabel}
        </span>
      </div>

      <div className="space-y-1 text-sm text-slate-500">
        <p>
          <span className="font-medium text-slate-700">Mobile:</span> {enquiry.mobile}
        </p>
        <p className={overdue ? 'text-red-600 font-semibold' : ''}>
          <span className={overdue ? 'font-semibold' : 'font-medium text-slate-700'}>
            Follow-up Date:
          </span>{' '}
          {formatDate(followupDate)}
          {overdue ? ' (Overdue)' : ''}
        </p>
        {enquiry.followup_remark ? (
          <p>
            <span className="font-medium text-slate-700">Remark:</span> {enquiry.followup_remark}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col md:flex-row justify-end gap-2 pt-1">
        {onConvertClick ? (
          <button
            type="button"
            className="w-full md:w-auto h-[44px] px-4 rounded-[10px] bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            onClick={() => onConvertClick(enquiry)}
            disabled={isAdmitted}
          >
            {isAdmitted ? 'Admitted' : 'Convert To Admission'}
          </button>
        ) : null}
        <button
          type="button"
          className="w-full md:w-auto h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
          onClick={() => onFollowupClick(enquiry)}
        >
          Follow-up
        </button>
      </div>
    </article>
  );
}

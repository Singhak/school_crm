import React from 'react';

const TERMINAL_STATUSES = ['admitted', 'lost', 'rejected', 'not_interested'];

export const ENQUIRY_STATUS_LABELS = {
  new: 'New',
  followup: 'Follow-up',
  visited: 'Visited',
  admitted: 'Admitted',
  lost: 'Rejected',
  rejected: 'Rejected',
  not_interested: 'Rejected',
};

export const ENQUIRY_STATUS_CLASSES = {
  new: 'bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-300',
  followup: 'bg-[var(--accent-amber-bg)] text-[var(--accent-amber-text)]',
  visited: 'bg-[var(--accent-amber-bg)] text-[var(--accent-amber-text)]',
  admitted: 'bg-[var(--accent-green-bg)] text-[var(--accent-green-text)]',
  lost: 'bg-[var(--accent-red-bg)] text-[var(--accent-red-text)]',
  rejected: 'bg-[var(--accent-red-bg)] text-[var(--accent-red-text)]',
  not_interested: 'bg-[var(--accent-red-bg)] text-[var(--accent-red-text)]',
};

export function formatEnquiryDate(value) {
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
  const statusLabel = ENQUIRY_STATUS_LABELS[statusKey] || enquiry.status;
  const badgeClass =
    ENQUIRY_STATUS_CLASSES[statusKey] || 'bg-[var(--bg-surface)] text-[var(--text-secondary)]';
  const followupDate = enquiry.next_followup_date || enquiry.followup_date;
  const isAdmitted = statusKey === 'admitted';

  return (
    <article
      className={`rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 p-5 flex flex-col justify-between gap-3 ${
        overdue
          ? 'border-red-500/70 bg-[var(--accent-red-bg)]'
          : 'border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--primary)]'
      }`}
      data-testid="enquiry-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {enquiry.student_name}
          </h3>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Class: {enquiry.class_seeking}
          </p>
        </div>
        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${badgeClass}`}
        >
          {statusLabel}
        </span>
      </div>

      <div className="space-y-1 text-sm text-[var(--text-muted)]">
        <p>
          <span className="font-medium text-[var(--text-secondary)]">Mobile:</span>{' '}
          {enquiry.mobile}
        </p>
        <p className={overdue ? 'text-[var(--accent-red-text)] font-semibold' : ''}>
          <span
            className={
              overdue ? 'font-semibold' : 'font-medium text-[var(--text-secondary)]'
            }
          >
            Follow-up Date:
          </span>{' '}
          {formatEnquiryDate(followupDate)}
          {overdue ? ' (Overdue)' : ''}
        </p>
        {enquiry.followup_remark ? (
          <p>
            <span className="font-medium text-[var(--text-secondary)]">Remark:</span>{' '}
            {enquiry.followup_remark}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col md:flex-row justify-end gap-2 pt-1">
        {onConvertClick ? (
          <button
            type="button"
            className="w-full md:w-auto h-[44px] px-4 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] text-sm font-semibold hover:bg-[var(--bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            onClick={() => onConvertClick(enquiry)}
            disabled={isAdmitted}
          >
            {isAdmitted ? 'Admitted' : 'Convert To Admission'}
          </button>
        ) : null}
        <button
          type="button"
          className="w-full md:w-auto h-[44px] px-4 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold cursor-pointer transition-colors"
          onClick={() => onFollowupClick(enquiry)}
        >
          Follow-up
        </button>
      </div>
    </article>
  );
}

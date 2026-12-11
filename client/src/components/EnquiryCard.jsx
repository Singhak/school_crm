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

export function getInitials(name) {
  if (!name) return 'ST';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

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
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
            {getInitials(enquiry.student_name)}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[var(--text-primary)] truncate">
              {enquiry.student_name}
            </h3>
            <p className="text-sm text-[var(--text-muted)] mt-0.5 truncate">
              Class {enquiry.class_seeking} &bull; {enquiry.mobile}
            </p>
          </div>
        </div>
        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ${badgeClass}`}
        >
          {statusLabel}
        </span>
      </div>

      <div className="space-y-1 text-sm text-[var(--text-muted)]">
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

      <div className="grid grid-cols-2 gap-2.5 pt-1">
        {onConvertClick ? (
          <button
            type="button"
            className="w-full h-[44px] px-3 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] text-sm font-semibold hover:bg-[var(--bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors truncate"
            onClick={() => onConvertClick(enquiry)}
            disabled={isAdmitted}
          >
            {isAdmitted ? 'Admitted' : 'Admit'}
          </button>
        ) : null}
        <button
          type="button"
          className={`w-full h-[44px] px-3 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold cursor-pointer transition-colors ${
            onConvertClick ? '' : 'col-span-2'
          }`}
          onClick={() => onFollowupClick(enquiry)}
        >
          Follow-up
        </button>
      </div>
    </article>
  );
}

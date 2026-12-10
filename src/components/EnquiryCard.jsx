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

export default function EnquiryCard({ enquiry, onFollowupClick }) {
  const overdue = isEnquiryOverdue(enquiry);
  const statusKey = String(enquiry.status || 'new').toLowerCase();
  const statusLabel = STATUS_LABELS[statusKey] || enquiry.status;
  const followupDate = enquiry.next_followup_date || enquiry.followup_date;

  return (
    <article
      className={`enquiry-card ${overdue ? 'enquiry-card--overdue' : ''}`}
      data-testid="enquiry-card"
    >
      <div className="enquiry-card__header">
        <div>
          <h3 className="enquiry-card__name">{enquiry.student_name}</h3>
          <p className="enquiry-card__class">Class: {enquiry.class_seeking}</p>
        </div>
        <span className={`status-badge status-badge--${statusKey}`}>
          {statusLabel}
        </span>
      </div>

      <div className="enquiry-card__details">
        <p>
          <strong>Mobile:</strong> {enquiry.mobile}
        </p>
        <p className={overdue ? 'text-overdue' : ''}>
          <strong>Follow-up Date:</strong> {formatDate(followupDate)}
          {overdue ? ' (Overdue)' : ''}
        </p>
        {enquiry.followup_remark ? (
          <p className="enquiry-card__remark">
            <strong>Remark:</strong> {enquiry.followup_remark}
          </p>
        ) : null}
      </div>

      <div className="enquiry-card__actions">
        <button
          type="button"
          className="btn-followup"
          onClick={() => onFollowupClick(enquiry)}
        >
          Follow-up
        </button>
      </div>
    </article>
  );
}

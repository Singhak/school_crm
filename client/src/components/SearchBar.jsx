import React from 'react';
import { CalendarIcon, SearchIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'new', label: 'New' },
  { value: 'followup', label: 'Follow-up' },
  { value: 'admitted', label: 'Admitted' },
  { value: 'rejected', label: 'Rejected' },
];

const FOLLOWUP_OPTIONS = [
  { value: '', label: 'All Follow-ups' },
  { value: 'today', label: 'Today' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'upcoming', label: 'Upcoming' },
];

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]';

const LABEL_CLASS = 'block text-sm font-medium text-[var(--text-secondary)] mb-1';

export default function SearchBar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  followup,
  onFollowupChange,
  customDate,
  onCustomDateChange,
}) {
  return (
    <div
      className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5 mb-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
      role="search"
    >
      <div>
        <label htmlFor="enquiry-search" className={LABEL_CLASS}>
          Search
        </label>
        <div className="relative">
          <SearchIcon className="w-[18px] h-[18px] text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="enquiry-search"
            type="text"
            className={`${INPUT_CLASS} pl-10`}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={MESSAGES.ENQUIRY_SEARCH_PLACEHOLDER}
          />
        </div>
      </div>

      <div>
        <label htmlFor="enquiry-status-filter" className={LABEL_CLASS}>
          Status
        </label>
        <select
          id="enquiry-status-filter"
          className={INPUT_CLASS}
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value || 'all'} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="enquiry-followup-filter" className={LABEL_CLASS}>
          Follow-up
        </label>
        <select
          id="enquiry-followup-filter"
          className={INPUT_CLASS}
          value={followup}
          onChange={(e) => {
            onFollowupChange(e.target.value);
            if (e.target.value && onCustomDateChange) {
              onCustomDateChange('');
            }
          }}
        >
          {FOLLOWUP_OPTIONS.map((opt) => (
            <option key={opt.value || 'all'} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="enquiry-date-filter" className={LABEL_CLASS}>
          Follow-up Date
        </label>
        <div className="relative">
          <CalendarIcon className="w-[18px] h-[18px] text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="enquiry-date-filter"
            type="date"
            className={`${INPUT_CLASS} pl-10`}
            value={customDate}
            onChange={(e) => {
              onCustomDateChange(e.target.value);
              if (e.target.value && onFollowupChange) {
                onFollowupChange('');
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}

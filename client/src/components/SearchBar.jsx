import React from 'react';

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
  'w-full h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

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
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-5 grid grid-cols-1 md:grid-cols-4 gap-4"
      role="search"
    >
      <div>
        <label htmlFor="enquiry-search" className={LABEL_CLASS}>
          Search
        </label>
        <input
          id="enquiry-search"
          type="text"
          className={INPUT_CLASS}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Student naam, mobile, class likho"
        />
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
        <input
          id="enquiry-date-filter"
          type="date"
          className={INPUT_CLASS}
          value={customDate}
          onChange={(e) => {
            if (onCustomDateChange) onCustomDateChange(e.target.value);
            if (e.target.value) onFollowupChange('');
          }}
        />
      </div>
    </div>
  );
}

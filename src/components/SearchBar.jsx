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
    <div className="search-bar" role="search">
      <div className="filter-group filter-search">
        <label htmlFor="enquiry-search">Search</label>
        <input
          id="enquiry-search"
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Student naam, mobile, class..."
        />
      </div>

      <div className="filter-group">
        <label htmlFor="enquiry-status-filter">Status</label>
        <select
          id="enquiry-status-filter"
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

      <div className="filter-group">
        <label htmlFor="enquiry-followup-filter">Follow-up</label>
        <select
          id="enquiry-followup-filter"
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

      <div className="filter-group">
        <label htmlFor="enquiry-date-filter">Follow-up Date</label>
        <input
          id="enquiry-date-filter"
          type="date"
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

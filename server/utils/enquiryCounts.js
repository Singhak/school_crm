const PENDING_STATUSES = new Set(['new', 'followup']);
const TERMINAL_STATUSES = new Set([
  'admitted',
  'cancelled',
  'lost',
  'rejected',
  'not_interested',
  'no_response',
]);

function normalizeStatus(status) {
  return String(status || 'new').trim().toLowerCase();
}

function getFollowupDateValue(enquiry) {
  const raw = (enquiry && (enquiry.next_followup_date || enquiry.followup_date)) || null;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getDayBounds(now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function isPendingFollowup(enquiry) {
  if (!enquiry) return false;
  const s = normalizeStatus(enquiry.status);
  if (TERMINAL_STATUSES.has(s)) return false;
  return PENDING_STATUSES.has(s);
}

function isTodayFollowup(enquiry, now = new Date()) {
  if (!isPendingFollowup(enquiry)) return false;
  const d = getFollowupDateValue(enquiry);
  if (!d) return false;
  const { start, end } = getDayBounds(now);
  return d >= start && d <= end;
}

function isOverdueFollowup(enquiry, now = new Date()) {
  if (!isPendingFollowup(enquiry)) return false;
  const d = getFollowupDateValue(enquiry);
  if (!d) return false;
  const { start } = getDayBounds(now);
  return d < start;
}

function getPendingFollowups(enquiries = []) {
  return (Array.isArray(enquiries) ? enquiries : []).filter(isPendingFollowup);
}

function getEnquiryCounts(enquiries = [], now = new Date()) {
  const list = Array.isArray(enquiries) ? enquiries : [];
  let pending = 0;
  let today = 0;
  let overdue = 0;
  let admitted = 0;
  let rejected = 0;

  for (const item of list) {
    const s = normalizeStatus(item && item.status);
    if (s === 'admitted') {
      admitted += 1;
    } else if (s === 'rejected' || s === 'lost' || s === 'not_interested' || s === 'cancelled') {
      rejected += 1;
    }
    if (isPendingFollowup(item)) {
      pending += 1;
      if (isTodayFollowup(item, now)) today += 1;
      else if (isOverdueFollowup(item, now)) overdue += 1;
    }
  }

  return {
    all: list.length,
    pending,
    today,
    overdue,
    admitted,
    rejected,
  };
}

function filterEnquiriesByKey(enquiries = [], filterKey = '', now = new Date()) {
  const list = Array.isArray(enquiries) ? enquiries : [];
  const key = String(filterKey || '').trim().toLowerCase();
  if (!key || key === 'all') return list;
  if (key === 'pending') return getPendingFollowups(list);
  if (key === 'today') return list.filter((e) => isTodayFollowup(e, now));
  if (key === 'overdue') return list.filter((e) => isOverdueFollowup(e, now));
  if (key === 'admitted') return list.filter((e) => normalizeStatus(e.status) === 'admitted');
  if (key === 'rejected') {
    return list.filter((e) => {
      const s = normalizeStatus(e.status);
      return s === 'rejected' || s === 'lost' || s === 'not_interested' || s === 'cancelled';
    });
  }
  return list;
}

module.exports = {
  PENDING_STATUSES,
  TERMINAL_STATUSES,
  isPendingFollowup,
  isTodayFollowup,
  isOverdueFollowup,
  getPendingFollowups,
  getEnquiryCounts,
  filterEnquiriesByKey,
};

const { formatDateYMD, normalizeDateOnly } = require('../attendance/attendance-validator');

function validateApplyTeacherLeave(payload = {}) {
  const errors = [];
  const teacherId = String(payload.teacherId || '').trim();
  const reason = String(payload.reason || '').trim();
  const appliedBy = String(payload.appliedBy || '').trim() || 'Teacher';

  if (!teacherId) {
    errors.push('Please select a teacher.');
  }

  if (!reason) {
    errors.push('Reason required for leave');
  }

  const fromDate = normalizeDateOnly(payload.fromDate);
  const toDate = normalizeDateOnly(payload.toDate);

  if (!fromDate) {
    errors.push('Please select a valid From date.');
  }
  if (!toDate) {
    errors.push('Please select a valid To date.');
  }

  if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
    errors.push('From date cannot be later than To date.');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      teacherId,
      fromDate,
      toDate,
      fromDateStr: fromDate ? formatDateYMD(fromDate) : '',
      toDateStr: toDate ? formatDateYMD(toDate) : '',
      reason,
      appliedBy,
    },
  };
}

function validateRejectTeacherLeave(payload = {}) {
  const errors = [];
  const reason = String(payload.reason || payload.rejectReason || '').trim();

  if (!reason) {
    errors.push('A reason is required for rejection.');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      reason,
    },
  };
}

function enumerateDateRange(fromDate, toDate) {
  const dates = [];
  const current = new Date(
    Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate())
  );
  const end = new Date(
    Date.UTC(toDate.getUTCFullYear(), toDate.getUTCMonth(), toDate.getUTCDate())
  );

  while (current.getTime() <= end.getTime()) {
    dates.push(new Date(current.getTime()));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

module.exports = {
  validateApplyTeacherLeave,
  validateRejectTeacherLeave,
  enumerateDateRange,
};

const { REMINDER_CHANNELS } = require('./attendance-reminder-model');
const { getTodayDateOnly, normalizeDateOnly } = require('./attendance-validator');

const MAX_BULK_ALERTS = 50;

function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function validateAbsentListQuery(query = {}) {
  const errors = [];
  const className = cleanString(query.class || query.className || '');
  const search = cleanString(query.search || '');

  const rawDate = query.date;
  const targetDate = rawDate ? normalizeDateOnly(rawDate) : getTodayDateOnly();
  if (!targetDate) {
    errors.push('Please select a valid date.');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      date: targetDate,
      className,
      search,
    },
  };
}

function validateSingleAlertInput(studentId, body = {}) {
  const errors = [];
  const cleanStudentId = cleanString(studentId ? String(studentId) : '');
  const message = cleanString(body.message || '');
  const channel = cleanString(body.channel || 'WhatsApp') || 'WhatsApp';

  if (!cleanStudentId) {
    errors.push('Student ID is required.');
  }

  const rawDate = body.date;
  const targetDate = rawDate ? normalizeDateOnly(rawDate) : getTodayDateOnly();
  if (!targetDate) {
    errors.push('Please select a valid date.');
  }

  if (!REMINDER_CHANNELS.includes(channel)) {
    errors.push('Channel must be WhatsApp.');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      studentId: cleanStudentId,
      date: targetDate,
      message,
      channel,
    },
  };
}

function validateBulkAlertInput(body = {}) {
  const errors = [];
  const className = cleanString(body.className || body.class || '');
  const message = cleanString(body.message || '');
  const channel = cleanString(body.channel || 'WhatsApp') || 'WhatsApp';

  const rawDate = body.date;
  const targetDate = rawDate ? normalizeDateOnly(rawDate) : getTodayDateOnly();
  if (!targetDate) {
    errors.push('Please select a valid date.');
  }

  let studentIds = null;
  if (body.studentIds !== undefined && body.studentIds !== null) {
    if (!Array.isArray(body.studentIds)) {
      errors.push('studentIds must be an array.');
    } else {
      studentIds = body.studentIds
        .map((id) => cleanString(id ? String(id) : ''))
        .filter(Boolean);
      if (studentIds.length > MAX_BULK_ALERTS) {
        errors.push(`Cannot send alerts to more than ${MAX_BULK_ALERTS} students at once.`);
      }
    }
  }

  if (!REMINDER_CHANNELS.includes(channel)) {
    errors.push('Channel must be WhatsApp.');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      date: targetDate,
      className,
      studentIds,
      message,
      channel,
    },
  };
}

module.exports = {
  MAX_BULK_ALERTS,
  validateAbsentListQuery,
  validateSingleAlertInput,
  validateBulkAlertInput,
};

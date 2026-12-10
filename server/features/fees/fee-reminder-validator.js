const { REMINDER_CHANNELS } = require('./fee-reminder-model');

const MAX_BULK_REMINDERS = 50;

function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function validateDueQuery(query = {}) {
  const errors = [];
  const className = cleanString(query.class || query.className || '');
  const search = cleanString(query.search || '');
  let minDue = null;

  if (query.minDue !== undefined && query.minDue !== null && String(query.minDue).trim() !== '') {
    const parsed = Number(query.minDue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      errors.push('minDue 0 ya usse zyada number hona chahiye');
    } else {
      minDue = Math.round(parsed * 100) / 100;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      className,
      search,
      minDue,
    },
  };
}

function validateSingleReminderInput(studentId, body = {}) {
  const errors = [];
  const cleanStudentId = cleanString(studentId ? String(studentId) : '');
  const message = cleanString(body.message || '');
  const channel = cleanString(body.channel || 'WhatsApp') || 'WhatsApp';

  if (!cleanStudentId) {
    errors.push('Student ID chahiye');
  }

  if (!REMINDER_CHANNELS.includes(channel)) {
    errors.push('Channel sirf WhatsApp ho sakta hai');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      studentId: cleanStudentId,
      message,
      channel,
    },
  };
}

function validateBulkReminderInput(body = {}) {
  const errors = [];
  const className = cleanString(body.className || body.class || '');
  const message = cleanString(body.message || '');
  const channel = cleanString(body.channel || 'WhatsApp') || 'WhatsApp';

  let studentIds = null;
  if (body.studentIds !== undefined && body.studentIds !== null) {
    if (!Array.isArray(body.studentIds)) {
      errors.push('studentIds ek array hona chahiye');
    } else {
      studentIds = body.studentIds
        .map((id) => cleanString(id ? String(id) : ''))
        .filter(Boolean);
      if (studentIds.length > MAX_BULK_REMINDERS) {
        errors.push(`Ek baar me max ${MAX_BULK_REMINDERS} students ko hi reminder bhej sakte hain`);
      }
    }
  }

  let minDue = null;
  if (body.minDue !== undefined && body.minDue !== null && String(body.minDue).trim() !== '') {
    const parsed = Number(body.minDue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      errors.push('minDue 0 ya usse zyada number hona chahiye');
    } else {
      minDue = Math.round(parsed * 100) / 100;
    }
  }

  if (!REMINDER_CHANNELS.includes(channel)) {
    errors.push('Channel sirf WhatsApp ho sakta hai');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      className,
      minDue,
      studentIds,
      message,
      channel,
    },
  };
}

module.exports = {
  MAX_BULK_REMINDERS,
  validateDueQuery,
  validateSingleReminderInput,
  validateBulkReminderInput,
};

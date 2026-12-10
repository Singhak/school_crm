const { DAYS } = require('./teacher-assign-model');

const DAY_ALIASES = {
  mon: 'Monday',
  monday: 'Monday',
  tue: 'Tuesday',
  tues: 'Tuesday',
  tuesday: 'Tuesday',
  wed: 'Wednesday',
  wednesday: 'Wednesday',
  thu: 'Thursday',
  thur: 'Thursday',
  thurs: 'Thursday',
  thursday: 'Thursday',
  fri: 'Friday',
  friday: 'Friday',
  sat: 'Saturday',
  saturday: 'Saturday',
};

function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function normalizeDay(raw) {
  const key = cleanString(raw).toLowerCase();
  if (!key) return '';
  return DAY_ALIASES[key] || null;
}

function validateAssignCreate(body = {}) {
  const errors = [];
  const teacherId = cleanString(String(body.teacherId || ''));
  const className = cleanString(String(body.className ?? body.class ?? ''));
  const subject = cleanString(String(body.subject || ''));
  const rawDay = cleanString(String(body.day || ''));
  const day = rawDay ? normalizeDay(rawDay) : '';
  const periodNum = Number(body.period);
  const startTime = cleanString(String(body.startTime || ''));
  const endTime = cleanString(String(body.endTime || ''));

  if (!teacherId) {
    errors.push('Teacher select karna zaroori hai');
  }
  if (!className) {
    errors.push('Class select karna zaroori hai');
  }
  if (!subject) {
    errors.push('Subject select karna zaroori hai');
  }
  if (!day || !DAYS.includes(day)) {
    errors.push('Day Monday se Saturday ke beech hona chahiye');
  }
  if (!Number.isInteger(periodNum) || periodNum < 1 || periodNum > 8) {
    errors.push('Period 1 se 8 ke beech hona chahiye');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      teacherId,
      className,
      subject,
      day: day || '',
      period: periodNum,
      startTime,
      endTime,
    },
  };
}

function validateAssignQuery(query = {}) {
  const errors = [];
  const teacherId = cleanString(String(query.teacherId || ''));
  const className = cleanString(String(query.className ?? query.class ?? ''));
  const rawDay = cleanString(String(query.day || ''));
  const day = rawDay ? normalizeDay(rawDay) : '';

  if (rawDay && day === null) {
    errors.push('Day Monday se Saturday ke beech hona chahiye');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      teacherId,
      className,
      day: day || '',
    },
  };
}

module.exports = {
  normalizeDay,
  validateAssignCreate,
  validateAssignQuery,
};

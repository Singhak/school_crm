const {
  formatDateYMD,
  getTodayDateOnly,
  isFutureDate,
  normalizeDateOnly,
} = require('../attendance/attendance-validator');

const TEACHER_MARKABLE_STATUSES = ['Present', 'Absent', 'Late', 'Leave'];

function validateMarkTeacherAttendance(payload = {}) {
  const errors = [];

  const normalizedDate = normalizeDateOnly(payload.date);
  if (!normalizedDate) {
    errors.push('Sahi date select karo');
  } else if (isFutureDate(normalizedDate)) {
    errors.push('Future date par Attendance nahi mark kar sakte');
  }

  const rawRecords = Array.isArray(payload.records)
    ? payload.records
    : Array.isArray(payload.entries)
      ? payload.entries
      : [];

  if (rawRecords.length === 0) {
    errors.push('Kam se kam ek Teacher ki Attendance honi chahiye');
  } else if (rawRecords.length > 50) {
    errors.push('Ek saath 50 se zyada Teachers ki Attendance nahi bhej sakte');
  }

  const seenTeacherIds = new Set();
  const records = [];

  for (let i = 0; i < rawRecords.length; i += 1) {
    const item = rawRecords[i] || {};
    const teacherId = String(item.teacherId || '').trim();
    const status = String(item.status || 'Present').trim();

    if (!teacherId) {
      errors.push(`Row ${i + 1}: Teacher ID zaroori hai`);
      continue;
    }

    if (seenTeacherIds.has(teacherId)) {
      errors.push('Ek Teacher ki ek din me ek hi Attendance ho sakti hai');
      continue;
    }
    seenTeacherIds.add(teacherId);

    if (!TEACHER_MARKABLE_STATUSES.includes(status)) {
      errors.push(`Row ${i + 1}: Status Present, Absent, Late ya Leave hona chahiye`);
      continue;
    }

    records.push({ teacherId, status });
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      date: normalizedDate,
      dateStr: normalizedDate ? formatDateYMD(normalizedDate) : '',
      records,
    },
  };
}

module.exports = {
  TEACHER_MARKABLE_STATUSES,
  formatDateYMD,
  getTodayDateOnly,
  isFutureDate,
  normalizeDateOnly,
  validateMarkTeacherAttendance,
};

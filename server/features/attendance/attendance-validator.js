const MARKABLE_STATUSES = ['Present', 'Absent', 'Late'];

function formatDateYMD(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayDateOnly() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function normalizeDateOnly(value) {
  if (!value) return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }

  const str = String(value).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month ||
      parsed.getUTCDate() !== day
    ) {
      return null;
    }
    return parsed;
  }

  const fallback = new Date(str);
  if (Number.isNaN(fallback.getTime())) return null;
  return new Date(
    Date.UTC(fallback.getUTCFullYear(), fallback.getUTCMonth(), fallback.getUTCDate())
  );
}

function isFutureDate(normalizedDate, todayDate = getTodayDateOnly()) {
  if (!normalizedDate) return false;
  return normalizedDate.getTime() > todayDate.getTime();
}

function validateMarkAttendance(payload = {}) {
  const errors = [];
  const className = String(payload.className || payload.class || '').trim();
  if (!className) {
    errors.push('Please select a class.');
  }

  const normalizedDate = normalizeDateOnly(payload.date);
  if (!normalizedDate) {
    errors.push('Please select a valid date.');
  } else if (isFutureDate(normalizedDate)) {
    errors.push('Attendance cannot be marked for a future date.');
  }

  const rawRecords = Array.isArray(payload.records)
    ? payload.records
    : Array.isArray(payload.entries)
      ? payload.entries
      : [];

  if (rawRecords.length === 0) {
    errors.push('Attendance for at least one student is required.');
  }

  const seenStudentIds = new Set();
  const records = [];

  for (let i = 0; i < rawRecords.length; i += 1) {
    const item = rawRecords[i] || {};
    const studentId = String(item.studentId || '').trim();
    const status = String(item.status || 'Present').trim();

    if (!studentId) {
      errors.push(`Row ${i + 1}: Student ID is required.`);
      continue;
    }

    if (seenStudentIds.has(studentId)) {
      errors.push('A student can only have one attendance entry per day.');
      continue;
    }
    seenStudentIds.add(studentId);

    if (!MARKABLE_STATUSES.includes(status)) {
      errors.push(`Row ${i + 1}: Status must be Present, Absent, or Late.`);
      continue;
    }

    records.push({ studentId, status });
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      className,
      date: normalizedDate,
      dateStr: normalizedDate ? formatDateYMD(normalizedDate) : '',
      records,
    },
  };
}

module.exports = {
  MARKABLE_STATUSES,
  formatDateYMD,
  getTodayDateOnly,
  normalizeDateOnly,
  isFutureDate,
  validateMarkAttendance,
};

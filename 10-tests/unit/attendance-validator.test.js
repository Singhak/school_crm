const test = require('node:test');
const assert = require('node:assert/strict');
const {
  formatDateYMD,
  getTodayDateOnly,
  normalizeDateOnly,
  validateMarkAttendance,
} = require('../../server/features/attendance/attendance-validator');

test('validateMarkAttendance accepts valid today attendance payload', () => {
  const todayStr = formatDateYMD(getTodayDateOnly());
  const res = validateMarkAttendance({
    className: 'Class 1',
    date: todayStr,
    records: [
      { studentId: 'stu-1', status: 'Present' },
      { studentId: 'stu-2', status: 'Absent' },
      { studentId: 'stu-3', status: 'Late' },
    ],
  });

  assert.equal(res.valid, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.sanitized.className, 'Class 1');
  assert.equal(res.sanitized.dateStr, todayStr);
  assert.equal(res.sanitized.records.length, 3);
});

test('validateMarkAttendance rejects future date with required error message', () => {
  const today = getTodayDateOnly();
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = formatDateYMD(tomorrow);

  const res = validateMarkAttendance({
    className: 'Class 1',
    date: tomorrowStr,
    records: [{ studentId: 'stu-1', status: 'Present' }],
  });

  assert.equal(res.valid, false);
  assert.ok(res.errors.includes('Attendance cannot be marked for a future date.'));
});

test('validateMarkAttendance rejects duplicate studentId in same payload', () => {
  const todayStr = formatDateYMD(getTodayDateOnly());
  const res = validateMarkAttendance({
    className: 'Class 1',
    date: todayStr,
    records: [
      { studentId: 'stu-1', status: 'Present' },
      { studentId: 'stu-1', status: 'Absent' },
    ],
  });

  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('one attendance entry per day')));
});

test('normalizeDateOnly parses YYYY-MM-DD to UTC midnight', () => {
  const d = normalizeDateOnly('2026-12-10');
  assert.ok(d instanceof Date);
  assert.equal(d.toISOString(), '2026-12-10T00:00:00.000Z');
});

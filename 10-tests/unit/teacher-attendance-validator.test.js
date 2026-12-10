const test = require('node:test');
const assert = require('node:assert/strict');

const {
  formatDateYMD,
  getTodayDateOnly,
  validateMarkTeacherAttendance,
} = require('../../server/features/teachers/teacher-attendance-validator');

test('validateMarkTeacherAttendance accepts valid today payload', () => {
  const todayStr = formatDateYMD(getTodayDateOnly());
  const res = validateMarkTeacherAttendance({
    date: todayStr,
    records: [
      { teacherId: 't1', status: 'Present' },
      { teacherId: 't2', status: 'Absent' },
      { teacherId: 't3', status: 'Late' },
    ],
  });

  assert.equal(res.valid, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.sanitized.dateStr, todayStr);
  assert.equal(res.sanitized.records.length, 3);
});

test('validateMarkTeacherAttendance blocks future date', () => {
  const tomorrow = new Date(getTodayDateOnly().getTime() + 24 * 60 * 60 * 1000);
  const res = validateMarkTeacherAttendance({
    date: formatDateYMD(tomorrow),
    records: [{ teacherId: 't1', status: 'Present' }],
  });

  assert.equal(res.valid, false);
  assert.equal(res.errors[0], 'Future date par Attendance nahi mark kar sakte');
});

test('validateMarkTeacherAttendance blocks duplicate teacherId in same request', () => {
  const todayStr = formatDateYMD(getTodayDateOnly());
  const res = validateMarkTeacherAttendance({
    date: todayStr,
    records: [
      { teacherId: 't1', status: 'Present' },
      { teacherId: 't1', status: 'Absent' },
    ],
  });

  assert.equal(res.valid, false);
  assert.equal(res.errors[0], 'Ek Teacher ki ek din me ek hi Attendance ho sakti hai');
});

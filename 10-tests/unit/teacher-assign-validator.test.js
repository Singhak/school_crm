const test = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeDay,
  validateAssignCreate,
  validateAssignQuery,
} = require('../../server/features/teachers/teacher-assign-validator');

test('normalizeDay supports full and short day names', () => {
  assert.equal(normalizeDay('mon'), 'Monday');
  assert.equal(normalizeDay('Monday'), 'Monday');
  assert.equal(normalizeDay('saturday'), 'Saturday');
  assert.equal(normalizeDay('Sunday'), null);
});

test('validateAssignCreate rejects missing required fields and invalid period/day', () => {
  const invalid = validateAssignCreate({
    teacherId: '',
    className: '',
    subject: '',
    day: 'Sunday',
    period: 9,
  });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.errors.length, 5);
});

test('validateAssignCreate accepts valid payload and normalizes day', () => {
  const valid = validateAssignCreate({
    teacherId: 't1',
    class: 'Class 1',
    subject: 'Maths',
    day: 'mon',
    period: 1,
    startTime: '08:00',
    endTime: '08:45',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.sanitized, {
    teacherId: 't1',
    className: 'Class 1',
    subject: 'Maths',
    day: 'Monday',
    period: 1,
    startTime: '08:00',
    endTime: '08:45',
  });
});

test('validateAssignQuery validates day filter', () => {
  const bad = validateAssignQuery({ day: 'Funday' });
  assert.equal(bad.valid, false);

  const ok = validateAssignQuery({ class: 'Class 1', day: 'Monday' });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized.className, 'Class 1');
  assert.equal(ok.sanitized.day, 'Monday');
});

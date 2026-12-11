const test = require('node:test');
const assert = require('node:assert/strict');

const {
  validateTeacherQuery,
  validateTeacherCreate,
  validateTeacherUpdate,
} = require('../../server/features/teachers/teacher-validator');

test('validateTeacherCreate accepts valid teacher payload', () => {
  const res = validateTeacherCreate({
    name: 'Ram',
    mobile: '9876543210',
    subjects: ['Maths'],
    qualification: 'B.Ed',
  });
  assert.equal(res.valid, true);
  assert.equal(res.sanitized.name, 'Ram');
  assert.equal(res.sanitized.mobile, '9876543210');
  assert.deepEqual(res.sanitized.subjects, ['Maths']);
  assert.equal(res.sanitized.status, 'Active');
});

test('validateTeacherCreate rejects invalid 10-digit mobile', () => {
  const res = validateTeacherCreate({
    name: 'Ram',
    mobile: '12345',
  });
  assert.equal(res.valid, false);
  assert.equal(res.errors[0], 'Mobile number must be 10 digits.');
});

test('validateTeacherCreate rejects missing name', () => {
  const res = validateTeacherCreate({
    name: '  ',
    mobile: '9876543210',
  });
  assert.equal(res.valid, false);
  assert.equal(res.errors[0], 'Teacher name is required.');
});

test('validateTeacherQuery sanitizes search, subject, and status', () => {
  const res = validateTeacherQuery({
    search: ' Ram ',
    subject: ' Maths ',
    status: 'active',
  });
  assert.equal(res.valid, true);
  assert.deepEqual(res.sanitized, {
    search: 'Ram',
    subject: 'Maths',
    status: 'Active',
  });
});

test('validateTeacherUpdate normalizes status and subjects', () => {
  const res = validateTeacherUpdate({
    name: 'Ram Kumar',
    subjects: ['Maths', 'Science'],
    status: 'inactive',
  });
  assert.equal(res.valid, true);
  assert.equal(res.sanitized.name, 'Ram Kumar');
  assert.deepEqual(res.sanitized.subjects, ['Maths', 'Science']);
  assert.equal(res.sanitized.status, 'Inactive');
});

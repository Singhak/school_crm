const test = require('node:test');
const assert = require('node:assert/strict');

const {
  validateStudentQuery,
  validateStudentInput,
  validateStudentUpdate,
} = require('../../server/features/student/student-validator');

test('validateStudentQuery sanitizes search and filters', () => {
  const res = validateStudentQuery({
    search: '  Riya ',
    class_name: ' Class 1 ',
    section: ' A ',
    status: 'ACTIVE',
  });
  assert.equal(res.valid, true);
  assert.deepEqual(res.sanitized, {
    search: 'Riya',
    class_name: 'Class 1',
    section: 'A',
    status: 'active',
  });
});

test('validateStudentQuery rejects invalid status', () => {
  const res = validateStudentQuery({ status: 'deleted' });
  assert.equal(res.valid, false);
  assert.ok(res.errors.includes('Status active ya inactive hona chahiye'));
});

test('validateStudentInput validates required student fields', () => {
  const valid = validateStudentInput({
    student_name: 'Riya Verma',
    parent_name: 'Suresh Verma',
    mobile: '9876543210',
    class_name: 'Class 1',
    section: 'A',
    gender: 'Female',
  });
  assert.equal(valid.valid, true);

  const invalid = validateStudentInput({ mobile: '12345' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.includes('Student Naam chahiye'));
  assert.ok(invalid.errors.includes('Section chahiye'));
  assert.ok(invalid.errors.includes('Mobile 10 digit ka hona chahiye'));
});

test('validateStudentUpdate validates name, class, section, mobile, and address', () => {
  const valid = validateStudentUpdate({
    student_name: ' Riya Verma ',
    class_name: ' Class 2 ',
    section: ' B ',
    mobile: '9876543210',
    address: ' Sector 15, Noida ',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.sanitized, {
    student_name: 'Riya Verma',
    class_name: 'Class 2',
    section: 'B',
    mobile: '9876543210',
    address: 'Sector 15, Noida',
  });

  const invalid = validateStudentUpdate({
    student_name: '',
    class_name: '',
    section: 'A',
    mobile: '12345',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.includes('Student Naam chahiye'));
  assert.ok(invalid.errors.includes('Class chahiye'));
  assert.ok(invalid.errors.includes('Mobile 10 digit ka hona chahiye'));
});

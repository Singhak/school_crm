const test = require('node:test');
const assert = require('node:assert/strict');
const { validateEnquiryInput } = require('../../src/features/enquiry/enquiry-validator');

function getFutureDateString(daysAhead = 5) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

test('valid enquiry input passes validation', () => {
  const result = validateEnquiryInput({
    student_name: 'Aarav',
    class_seeking: 'Class 5',
    parent_name: 'Ramesh',
    mobile: '9876543210',
    source: 'Walk-in',
    followup_date: getFutureDateString(5),
  });

  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.sanitized.student_name, 'Aarav');
  assert.equal(result.sanitized.mobile, '9876543210');
  assert.ok(result.sanitized.followup_date instanceof Date);
});

test('missing mandatory fields returns validation errors including followup_date', () => {
  const result = validateEnquiryInput({});
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Student Naam chahiye'));
  assert.ok(result.errors.includes('Class Seeking chahiye'));
  assert.ok(result.errors.includes('Parent Naam chahiye'));
  assert.ok(result.errors.includes('Mobile chahiye'));
  assert.ok(result.errors.includes('Source chahiye'));
  assert.ok(result.errors.includes('Follow-up Date chahiye'));
});

test('past followup_date fails validation', () => {
  const result = validateEnquiryInput({
    student_name: 'Aarav',
    class_seeking: 'Class 5',
    parent_name: 'Ramesh',
    mobile: '9876543210',
    source: 'Walk-in',
    followup_date: getFutureDateString(-1),
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Follow-up Date aaj se pehle ki nahi ho sakti'));
});

test('9 digit mobile fails with 10 digit error', () => {
  const result = validateEnquiryInput({
    student_name: 'Aarav',
    class_seeking: 'Class 5',
    parent_name: 'Ramesh',
    mobile: '987654321',
    source: 'Walk-in',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Mobile 10 digit ka hona chahiye'));
});

test('non-numeric 10 char mobile fails validation', () => {
  const result = validateEnquiryInput({
    student_name: 'Aarav',
    class_seeking: 'Class 5',
    parent_name: 'Ramesh',
    mobile: '98765abc10',
    source: 'Phone',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Mobile 10 digit ka hona chahiye'));
});

test('invalid source fails validation', () => {
  const result = validateEnquiryInput({
    student_name: 'Aarav',
    class_seeking: 'Class 5',
    parent_name: 'Ramesh',
    mobile: '9876543210',
    source: 'TV Ad',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Source sahi nahi hai'));
});

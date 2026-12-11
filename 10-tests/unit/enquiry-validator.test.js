const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateEnquiryInput,
  validateFollowupInput,
} = require('../../server/features/enquiry/enquiry-validator');

test('valid enquiry input passes validation', () => {
  const result = validateEnquiryInput({
    student_name: 'Aarav',
    class_seeking: 'Class 5',
    parent_name: 'Ramesh',
    mobile: '9876543210',
    source: 'Walk-in',
    followup_date: '2026-12-15',
  });

  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.sanitized.student_name, 'Aarav');
  assert.equal(result.sanitized.mobile, '9876543210');
  assert.ok(result.sanitized.followup_date instanceof Date);
});

test('missing mandatory fields returns validation errors', () => {
  const result = validateEnquiryInput({});
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Student name is required.'));
  assert.ok(result.errors.includes('Class seeking is required.'));
  assert.ok(result.errors.includes('Parent name is required.'));
  assert.ok(result.errors.includes('Mobile number is required.'));
  assert.ok(result.errors.includes('Source is required.'));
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
  assert.ok(result.errors.includes('Mobile number must be 10 digits.'));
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
  assert.ok(result.errors.includes('Mobile number must be 10 digits.'));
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
  assert.ok(result.errors.includes('Invalid source.'));
});

test('validateFollowupInput passes with valid remark and future date', () => {
  const result = validateFollowupInput(
    {
      followup_remark: 'Parent ne kal call karne ko kaha',
      next_followup_date: '2026-12-12',
      status: 'followup',
    },
    { now: new Date('2026-12-10T10:00:00Z') }
  );

  assert.equal(result.valid, true);
  assert.equal(result.sanitized.followup_remark, 'Parent ne kal call karne ko kaha');
  assert.ok(result.sanitized.next_followup_date instanceof Date);
});

test('validateFollowupInput fails when remark is empty', () => {
  const result = validateFollowupInput(
    {
      followup_remark: '   ',
      next_followup_date: '2026-12-12',
    },
    { now: new Date('2026-12-10T10:00:00Z') }
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Follow-up remark is required.'));
});

test('validateFollowupInput fails when status is lost without reason', () => {
  const result = validateFollowupInput(
    {
      followup_remark: 'Parent ne mana kar diya',
      status: 'lost',
      lost_reason: '',
    },
    { now: new Date('2026-12-10T10:00:00Z') }
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Lost reason is required.'));
});

test('validateFollowupInput fails when next_followup_date is in the past', () => {
  const result = validateFollowupInput(
    {
      followup_remark: 'Call done',
      next_followup_date: '2026-12-09',
    },
    { now: new Date('2026-12-10T10:00:00Z') }
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Follow-up date cannot be in the past.'));
});

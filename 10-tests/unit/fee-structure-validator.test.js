const test = require('node:test');
const assert = require('node:assert/strict');

const { validateFeeStructureInput } = require('../../server/features/fees/fee-structure-validator');

test('validateFeeStructureInput - valid input auto-calculates totalAmount', () => {
  const result = validateFeeStructureInput({
    className: 'Class 1',
    academicYear: '2026-27',
    feeItems: [
      { name: 'Tuition', amount: 2500, type: 'monthly' },
      { name: 'Admission', amount: 5000, type: 'one-time' },
      { name: 'Exam', amount: 1200, type: 'annual' },
      { name: 'Transport', amount: 1000, type: 'monthly' },
    ],
  });

  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.sanitized.className, 'Class 1');
  assert.equal(result.sanitized.academicYear, '2026-27');
  assert.equal(result.sanitized.totalAmount, 9700);
  assert.equal(result.sanitized.isActive, true);
});

test('validateFeeStructureInput - rejects missing className, academicYear, or empty feeItems', () => {
  const result = validateFeeStructureInput({
    className: '',
    academicYear: '',
    feeItems: [],
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Class is required.'));
  assert.ok(result.errors.includes('Academic year is required.'));
  assert.ok(result.errors.includes('At least one fee item is required.'));
});

test('validateFeeStructureInput - rejects negative amount or invalid item type', () => {
  const result = validateFeeStructureInput({
    className: 'Class 2',
    academicYear: '2026-27',
    feeItems: [{ name: 'Tuition', amount: -500, type: 'weekly' }],
  });

  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 2);
});

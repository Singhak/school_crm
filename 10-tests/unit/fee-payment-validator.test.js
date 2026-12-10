const test = require('node:test');
const assert = require('node:assert/strict');

const { validateFeeCollectInput } = require('../../server/features/fees/fee-payment-validator');

test('validateFeeCollectInput - accepts valid input and normalizes paymentMode', () => {
  const result = validateFeeCollectInput(
    {
      studentId: 'stu-1',
      amountPaid: 2500,
      paymentMode: 'upi',
      remark: 'Term 1 fee',
    },
    { dueAmount: 5000 }
  );

  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.sanitized.studentId, 'stu-1');
  assert.equal(result.sanitized.amountPaid, 2500);
  assert.equal(result.sanitized.paymentMode, 'UPI');
  assert.equal(result.sanitized.remark, 'Term 1 fee');
});

test('validateFeeCollectInput - rejects zero or negative amountPaid', () => {
  const zeroRes = validateFeeCollectInput({
    studentId: 'stu-1',
    amountPaid: 0,
    paymentMode: 'Cash',
  });
  assert.equal(zeroRes.valid, false);
  assert.ok(zeroRes.errors.includes('Amount 0 se zyada hona chahiye'));

  const negRes = validateFeeCollectInput({
    studentId: 'stu-1',
    amountPaid: -100,
    paymentMode: 'Card',
  });
  assert.equal(negRes.valid, false);
  assert.ok(negRes.errors.includes('Amount 0 se zyada hona chahiye'));
});

test('validateFeeCollectInput - rejects amountPaid greater than dueAmount', () => {
  const result = validateFeeCollectInput(
    {
      studentId: 'stu-1',
      amountPaid: 6000,
      paymentMode: 'Cash',
    },
    { dueAmount: 5000 }
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Due se zyada Fee nahi le sakte'));
});

test('validateFeeCollectInput - rejects missing studentId and invalid paymentMode', () => {
  const result = validateFeeCollectInput({
    studentId: '',
    amountPaid: 1000,
    paymentMode: 'Cheque',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Student select karna zaroori hai'));
  assert.ok(result.errors.includes('Payment Mode Cash, UPI ya Card hona chahiye'));
});

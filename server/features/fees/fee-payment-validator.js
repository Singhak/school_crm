const { PAYMENT_MODES } = require('./fee-payment-model');

function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function normalizePaymentMode(raw) {
  const val = cleanString(raw).toLowerCase();
  if (val === 'cash') return 'Cash';
  if (val === 'upi') return 'UPI';
  if (val === 'card') return 'Card';
  return '';
}

function validateFeeCollectInput(body = {}, { dueAmount } = {}) {
  const errors = [];

  const studentId = cleanString(body.studentId ? String(body.studentId) : '');
  const rawAmount = body.amountPaid;
  const amountPaid = Number(rawAmount);
  const paymentMode = normalizePaymentMode(body.paymentMode);
  const remark = cleanString(body.remark);

  let paymentDate = new Date();
  if (body.paymentDate !== undefined && body.paymentDate !== null && body.paymentDate !== '') {
    const parsedDate = new Date(body.paymentDate);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('Payment Date sahi nahi hai');
    } else {
      paymentDate = parsedDate;
    }
  }

  if (!studentId) {
    errors.push('Student select karna zaroori hai');
  }

  if (
    rawAmount === undefined ||
    rawAmount === null ||
    rawAmount === '' ||
    !Number.isFinite(amountPaid) ||
    amountPaid <= 0
  ) {
    errors.push('Amount 0 se zyada hona chahiye');
  } else if (
    dueAmount !== undefined &&
    dueAmount !== null &&
    Number.isFinite(Number(dueAmount)) &&
    amountPaid > Number(dueAmount)
  ) {
    errors.push('Due se zyada Fee nahi le sakte');
  }

  if (!paymentMode || !PAYMENT_MODES.includes(paymentMode)) {
    errors.push('Payment Mode Cash, UPI ya Card hona chahiye');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      studentId,
      amountPaid: Number.isFinite(amountPaid) ? Math.round(amountPaid * 100) / 100 : 0,
      paymentMode,
      paymentDate,
      remark,
    },
  };
}

function validateCorrectionInput(body = {}) {
  const errors = [];

  const originalReceiptNo = cleanString(
    body.originalReceiptNo ? String(body.originalReceiptNo) : body.receiptNo ? String(body.receiptNo) : ''
  );
  const rawAmount =
    body.correctionAmount !== undefined ? body.correctionAmount : body.amountPaid;
  const correctionAmount = Number(rawAmount);
  const reason = cleanString(body.reason);
  const remark = cleanString(body.remark);

  if (!reason) {
    errors.push('Reason required for correction');
  }

  if (!originalReceiptNo) {
    errors.push('Original Receipt No zaroori hai');
  }

  if (
    rawAmount === undefined ||
    rawAmount === null ||
    rawAmount === '' ||
    !Number.isFinite(correctionAmount) ||
    correctionAmount >= 0
  ) {
    errors.push('Correction amount negative hona chahiye (e.g. -500)');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      originalReceiptNo,
      correctionAmount: Number.isFinite(correctionAmount)
        ? Math.round(correctionAmount * 100) / 100
        : 0,
      reason,
      remark,
    },
  };
}

module.exports = {
  validateFeeCollectInput,
  validateCorrectionInput,
  normalizePaymentMode,
};

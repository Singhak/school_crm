const { FEE_ITEM_TYPES } = require('./fee-structure-model');

function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function validateFeeStructureInput(body = {}) {
  const errors = [];

  const className = cleanString(body.className || body.class_name || body.class);
  const academicYear = cleanString(body.academicYear || body.academic_year || body.year);
  const rawItems = Array.isArray(body.feeItems) ? body.feeItems : [];
  const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

  if (!className) {
    errors.push('Class chahiye');
  }

  if (!academicYear) {
    errors.push('Academic Year chahiye');
  }

  if (rawItems.length === 0) {
    errors.push('Kam se kam ek Fee Item chahiye');
  }

  const sanitizedItems = [];
  rawItems.forEach((item, index) => {
    const name = cleanString(item && item.name);
    const rawAmount = item ? item.amount : undefined;
    const amount = Number(rawAmount);
    const rawType = cleanString(item && item.type).toLowerCase() || 'monthly';

    if (!name) {
      errors.push(`Fee item #${index + 1} ka naam chahiye`);
    }

    if (
      rawAmount === undefined ||
      rawAmount === null ||
      rawAmount === '' ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      errors.push(`Fee item "${name || `#${index + 1}`}" ka amount 0 ya usse zyada hona chahiye`);
    }

    if (!FEE_ITEM_TYPES.includes(rawType)) {
      errors.push(`Fee item "${name || `#${index + 1}`}" ka type invalid hai`);
    }

    sanitizedItems.push({
      name,
      amount: Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0,
      type: rawType,
    });
  });

  const totalAmount =
    Math.round(sanitizedItems.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      className,
      academicYear,
      feeItems: sanitizedItems,
      totalAmount,
      isActive,
    },
  };
}

module.exports = {
  validateFeeStructureInput,
};

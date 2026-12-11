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
    errors.push('Class is required.');
  }

  if (!academicYear) {
    errors.push('Academic year is required.');
  }

  if (rawItems.length === 0) {
    errors.push('At least one fee item is required.');
  }

  const sanitizedItems = [];
  rawItems.forEach((item, index) => {
    const name = cleanString(item && item.name);
    const rawAmount = item ? item.amount : undefined;
    const amount = Number(rawAmount);
    const rawType = cleanString(item && item.type).toLowerCase() || 'monthly';

    if (!name) {
      errors.push(`Fee item #${index + 1} name is required.`);
    }

    if (
      rawAmount === undefined ||
      rawAmount === null ||
      rawAmount === '' ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      errors.push(`Fee item "${name || `#${index + 1}`}" amount must be 0 or greater.`);
    }

    if (!FEE_ITEM_TYPES.includes(rawType)) {
      errors.push(`Fee item "${name || `#${index + 1}`}" has an invalid type.`);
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

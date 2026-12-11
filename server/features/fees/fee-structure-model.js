const mongoose = require('mongoose');

const FEE_ITEM_TYPES = ['monthly', 'quarterly', 'half-yearly', 'annual', 'one-time'];

const feeItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Fee item name is required.'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Fee item amount is required.'],
      min: [0, 'Amount must be 0 or greater.'],
    },
    type: {
      type: String,
      enum: FEE_ITEM_TYPES,
      default: 'monthly',
      trim: true,
    },
  },
  { _id: false }
);

const feeStructureSchema = new mongoose.Schema(
  {
    className: {
      type: String,
      required: [true, 'Class is required.'],
      trim: true,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required.'],
      trim: true,
    },
    feeItems: {
      type: [feeItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'At least one fee item is required.',
      },
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required.'],
      min: [0, 'Total amount must be 0 or greater.'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'fee_structures',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

feeStructureSchema.index({ className: 1, academicYear: 1 }, { unique: true });

const FeeStructure =
  mongoose.models.FeeStructure || mongoose.model('FeeStructure', feeStructureSchema);

module.exports = {
  FeeStructure,
  FEE_ITEM_TYPES,
};

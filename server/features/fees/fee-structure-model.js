const mongoose = require('mongoose');

const FEE_ITEM_TYPES = ['monthly', 'quarterly', 'half-yearly', 'annual', 'one-time'];

const feeItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Fee item naam chahiye'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Fee item amount chahiye'],
      min: [0, 'Amount 0 ya usse zyada hona chahiye'],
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
      required: [true, 'Class chahiye'],
      trim: true,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic Year chahiye'],
      trim: true,
    },
    feeItems: {
      type: [feeItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'Kam se kam ek Fee Item chahiye',
      },
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total Amount chahiye'],
      min: [0, 'Total Amount 0 ya usse zyada hona chahiye'],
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

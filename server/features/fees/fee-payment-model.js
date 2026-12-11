const mongoose = require('mongoose');

const PAYMENT_MODES = ['Cash', 'UPI', 'Card'];
const PAYMENT_TYPES = ['payment', 'correction'];

const feePaymentSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID is required.'],
    },
    feeStructureId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FeeStructure',
      default: null,
    },
    type: {
      type: String,
      enum: PAYMENT_TYPES,
      default: 'payment',
    },
    amountPaid: {
      type: Number,
      required: [true, 'Amount is required.'],
      validate: {
        validator(val) {
          if (this.type === 'correction') {
            return Number.isFinite(val) && val !== 0;
          }
          return Number.isFinite(val) && val > 0;
        },
        message: 'Invalid amount.',
      },
    },
    paymentMode: {
      type: String,
      enum: PAYMENT_MODES,
      required: [true, 'Payment mode is required.'],
      trim: true,
    },
    receiptNo: {
      type: String,
      required: [true, 'Receipt number is required.'],
      unique: true,
      trim: true,
    },
    linkedReceiptNo: {
      type: String,
      default: '',
      trim: true,
    },
    reason: {
      type: String,
      default: '',
      trim: true,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    remark: {
      type: String,
      default: '',
      trim: true,
    },
    collectedBy: {
      type: String,
      default: '',
      trim: true,
    },
    correctedBy: {
      type: String,
      default: '',
      trim: true,
    },
    correctedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'fee_payments',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

feePaymentSchema.index({ studentId: 1, paymentDate: -1 });

const FeePayment =
  mongoose.models.FeePayment || mongoose.model('FeePayment', feePaymentSchema);

module.exports = {
  FeePayment,
  PAYMENT_MODES,
  PAYMENT_TYPES,
};

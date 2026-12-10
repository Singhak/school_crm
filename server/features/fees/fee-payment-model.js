const mongoose = require('mongoose');

const PAYMENT_MODES = ['Cash', 'UPI', 'Card'];

const feePaymentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID chahiye'],
    },
    feeStructureId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FeeStructure',
      default: null,
    },
    amountPaid: {
      type: Number,
      required: [true, 'Amount chahiye'],
      min: [0.01, 'Amount 0 se zyada hona chahiye'],
    },
    paymentMode: {
      type: String,
      enum: PAYMENT_MODES,
      required: [true, 'Payment Mode chahiye'],
      trim: true,
    },
    receiptNo: {
      type: String,
      required: [true, 'Receipt No chahiye'],
      unique: true,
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
};

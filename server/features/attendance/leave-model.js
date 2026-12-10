const mongoose = require('mongoose');

const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected'];

const leaveSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student select karna zaroori hai'],
    },
    fromDate: {
      type: Date,
      required: [true, 'From Date chahiye'],
    },
    toDate: {
      type: Date,
      required: [true, 'To Date chahiye'],
    },
    reason: {
      type: String,
      required: [true, 'Reason required for leave'],
      trim: true,
    },
    status: {
      type: String,
      enum: LEAVE_STATUSES,
      default: 'Pending',
      required: true,
    },
    appliedBy: {
      type: String,
      trim: true,
      default: 'Parent',
    },
    approvedBy: {
      type: String,
      trim: true,
      default: '',
    },
    rejectReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'leaves',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

leaveSchema.index({ studentId: 1, fromDate: 1, toDate: 1 });
leaveSchema.index({ status: 1 });

const Leave = mongoose.models.Leave || mongoose.model('Leave', leaveSchema);

module.exports = {
  Leave,
  LEAVE_STATUSES,
};

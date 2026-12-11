const mongoose = require('mongoose');

const REMINDER_CHANNELS = ['WhatsApp'];
const REMINDER_STATUSES = ['Sent', 'Failed'];

const feeReminderSchema = new mongoose.Schema(
  {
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
    dueAmount: {
      type: Number,
      required: [true, 'Due amount is required.'],
      min: [0.01, 'Due amount must be greater than 0.'],
    },
    message: {
      type: String,
      required: [true, 'Reminder message is required.'],
      trim: true,
    },
    channel: {
      type: String,
      enum: REMINDER_CHANNELS,
      default: 'WhatsApp',
      trim: true,
    },
    status: {
      type: String,
      enum: REMINDER_STATUSES,
      default: 'Sent',
      trim: true,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
    sentBy: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    collection: 'fee_reminders',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

feeReminderSchema.index({ studentId: 1, sentAt: -1 });
feeReminderSchema.index({ sentAt: -1 });

const FeeReminder =
  mongoose.models.FeeReminder || mongoose.model('FeeReminder', feeReminderSchema);

module.exports = {
  FeeReminder,
  REMINDER_CHANNELS,
  REMINDER_STATUSES,
};

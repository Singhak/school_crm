const mongoose = require('mongoose');

const NOTIFICATION_CHANNELS = ['WhatsApp'];
const NOTIFICATION_STATUSES = ['Sent', 'Failed'];

const resultNotificationSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: [true, 'Exam ID is required.'],
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID is required.'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required.'],
      trim: true,
    },
    channel: {
      type: String,
      enum: NOTIFICATION_CHANNELS,
      default: 'WhatsApp',
      trim: true,
    },
    status: {
      type: String,
      enum: NOTIFICATION_STATUSES,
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
    collection: 'result_notifications',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

resultNotificationSchema.index({ examId: 1, studentId: 1, status: 1 });
resultNotificationSchema.index({ examId: 1, sentAt: -1 });

const ResultNotification =
  mongoose.models.ResultNotification ||
  mongoose.model('ResultNotification', resultNotificationSchema);

module.exports = {
  ResultNotification,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES,
};

const mongoose = require('mongoose');

const NOTIFICATION_TYPES = ['Notice', 'Homework'];
const NOTIFICATION_CHANNELS = ['WhatsApp'];
const NOTIFICATION_STATUSES = ['Sent', 'Failed', 'Pending'];

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: [true, 'Notification type required hai'],
      trim: true,
    },
    refId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Reference ID required hai'],
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID required hai'],
    },
    message: {
      type: String,
      required: [true, 'Notification message required hai'],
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
      default: 'Admin',
      trim: true,
    },
  },
  {
    collection: 'notifications',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

notificationSchema.index({ type: 1, refId: 1, studentId: 1, status: 1 });
notificationSchema.index({ sentAt: -1 });

const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);

module.exports = {
  Notification,
  NOTIFICATION_TYPES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES,
};

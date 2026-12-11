const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'Notice',
  'Homework',
  'FeesReminder',
  'Fees Reminder',
  'Absent',
  'Result',
  'General',
];
const NOTIFICATION_CHANNELS = ['InApp', 'WhatsApp', 'SMS', 'FCM'];
const NOTIFICATION_STATUSES = ['Pending', 'Sent', 'Failed', 'Read'];

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: [true, 'Notification type is required.'],
      trim: true,
    },
    refId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    title: {
      type: String,
      default: '',
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Notification message is required.'],
      trim: true,
    },
    mobile: {
      type: String,
      default: '',
      trim: true,
    },
    templateName: {
      type: String,
      default: '',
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
    readAt: {
      type: Date,
      default: null,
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
notificationSchema.index({ type: 1, studentId: 1, sentAt: -1 });
notificationSchema.index({ userId: 1, status: 1, sentAt: -1 });
notificationSchema.index({ sentAt: -1 });

const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);

module.exports = {
  Notification,
  NOTIFICATION_TYPES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES,
};

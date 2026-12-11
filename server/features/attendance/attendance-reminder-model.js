const mongoose = require('mongoose');

const REMINDER_CHANNELS = ['WhatsApp'];
const REMINDER_STATUSES = ['Sent', 'Failed', 'Pending'];

const attendanceReminderSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID is required.'],
    },
    attendanceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Attendance',
      required: [true, 'Attendance ID is required.'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required.'],
    },
    message: {
      type: String,
      required: [true, 'Alert message is required.'],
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
    collection: 'attendance_reminders',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

attendanceReminderSchema.index({ studentId: 1, date: 1 });
attendanceReminderSchema.index({ studentId: 1, sentAt: -1 });
attendanceReminderSchema.index({ date: -1 });

const AttendanceReminder =
  mongoose.models.AttendanceReminder ||
  mongoose.model('AttendanceReminder', attendanceReminderSchema);

module.exports = {
  AttendanceReminder,
  REMINDER_CHANNELS,
  REMINDER_STATUSES,
};

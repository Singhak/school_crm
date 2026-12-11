const mongoose = require('mongoose');

const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Late', 'Leave'];
const ATTENDANCE_TYPES = ['original', 'correction'];

const attendanceSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID is required.'],
    },
    className: {
      type: String,
      required: [true, 'Class is required.'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required.'],
    },
    status: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      required: [true, 'Attendance status is required.'],
      default: 'Present',
    },
    type: {
      type: String,
      enum: ATTENDANCE_TYPES,
      default: 'original',
    },
    linkedAttendanceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Attendance',
      default: null,
    },
    originalStatus: {
      type: String,
      enum: [...ATTENDANCE_STATUSES, null],
      default: null,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    markedBy: {
      type: String,
      required: [true, 'Marked by is required.'],
      trim: true,
      default: 'Teacher',
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
    correctedBy: {
      type: String,
      trim: true,
      default: '',
    },
    correctedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'attendances',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

attendanceSchema.index(
  { studentId: 1, date: 1 },
  { unique: true, partialFilterExpression: { type: 'original' } }
);
attendanceSchema.index({ studentId: 1, date: 1, type: 1 });
attendanceSchema.index({ linkedAttendanceId: 1 });
attendanceSchema.index({ className: 1, date: 1 });

const Attendance =
  mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);

module.exports = {
  Attendance,
  ATTENDANCE_STATUSES,
  ATTENDANCE_TYPES,
};

const mongoose = require('mongoose');

const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Late', 'Leave'];

const attendanceSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID chahiye'],
    },
    className: {
      type: String,
      required: [true, 'Class chahiye'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Date chahiye'],
    },
    status: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      required: [true, 'Attendance status chahiye'],
      default: 'Present',
    },
    markedBy: {
      type: String,
      required: [true, 'Marked by chahiye'],
      trim: true,
      default: 'Teacher',
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'attendances',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

attendanceSchema.index({ studentId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ className: 1, date: 1 });

const Attendance =
  mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);

module.exports = {
  Attendance,
  ATTENDANCE_STATUSES,
};

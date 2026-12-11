const mongoose = require('mongoose');

const TEACHER_ATTENDANCE_STATUSES = ['Present', 'Absent', 'Late', 'Leave'];

const teacherAttendanceSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: [true, 'Teacher ID is required.'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required.'],
    },
    status: {
      type: String,
      enum: TEACHER_ATTENDANCE_STATUSES,
      required: [true, 'Attendance status is required.'],
      default: 'Present',
    },
    markedBy: {
      type: String,
      required: [true, 'Marked by is required.'],
      trim: true,
      default: 'Admin',
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
    type: {
      type: String,
      enum: ['original', 'correction'],
      default: 'original',
    },
    linkedId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeacherAttendance',
      default: null,
    },
    originalStatus: {
      type: String,
      enum: [...TEACHER_ATTENDANCE_STATUSES, ''],
      default: '',
    },
    reason: {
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
    collection: 'teacher_attendances',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

teacherAttendanceSchema.index(
  { teacherId: 1, date: 1 },
  { unique: true, partialFilterExpression: { type: 'original' } }
);
teacherAttendanceSchema.index({ teacherId: 1, date: 1, type: 1 });
teacherAttendanceSchema.index({ linkedId: 1 });
teacherAttendanceSchema.index({ date: 1 });

const TeacherAttendance =
  mongoose.models.TeacherAttendance ||
  mongoose.model('TeacherAttendance', teacherAttendanceSchema);

module.exports = {
  TeacherAttendance,
  TEACHER_ATTENDANCE_STATUSES,
};


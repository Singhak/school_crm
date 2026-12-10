const mongoose = require('mongoose');

const TEACHER_ATTENDANCE_STATUSES = ['Present', 'Absent', 'Late', 'Leave'];

const teacherAttendanceSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: [true, 'Teacher ID chahiye'],
    },
    date: {
      type: Date,
      required: [true, 'Date chahiye'],
    },
    status: {
      type: String,
      enum: TEACHER_ATTENDANCE_STATUSES,
      required: [true, 'Attendance status chahiye'],
      default: 'Present',
    },
    markedBy: {
      type: String,
      required: [true, 'Marked by chahiye'],
      trim: true,
      default: 'Admin',
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'teacher_attendances',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

teacherAttendanceSchema.index({ teacherId: 1, date: 1 }, { unique: true });
teacherAttendanceSchema.index({ date: 1 });

const TeacherAttendance =
  mongoose.models.TeacherAttendance ||
  mongoose.model('TeacherAttendance', teacherAttendanceSchema);

module.exports = {
  TeacherAttendance,
  TEACHER_ATTENDANCE_STATUSES,
};


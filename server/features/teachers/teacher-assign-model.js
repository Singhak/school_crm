const mongoose = require('mongoose');

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const teacherAssignSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: [true, 'Teacher is required.'],
    },
    className: {
      type: String,
      required: [true, 'Class is required.'],
      trim: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required.'],
      trim: true,
    },
    day: {
      type: String,
      enum: DAYS,
      required: [true, 'Day is required.'],
    },
    period: {
      type: Number,
      required: [true, 'Period is required.'],
      min: [1, 'Period must be between 1 and 8.'],
      max: [8, 'Period must be between 1 and 8.'],
    },
    startTime: {
      type: String,
      default: '',
      trim: true,
    },
    endTime: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    collection: 'teacher_assigns',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

teacherAssignSchema.index({ teacherId: 1, day: 1, period: 1 }, { unique: true });
teacherAssignSchema.index({ className: 1, day: 1, period: 1 }, { unique: true });

const TeacherAssign =
  mongoose.models.TeacherAssign || mongoose.model('TeacherAssign', teacherAssignSchema);

module.exports = {
  TeacherAssign,
  DAYS,
};

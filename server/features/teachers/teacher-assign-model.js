const mongoose = require('mongoose');

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const teacherAssignSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: [true, 'Teacher chahiye'],
    },
    className: {
      type: String,
      required: [true, 'Class chahiye'],
      trim: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject chahiye'],
      trim: true,
    },
    day: {
      type: String,
      enum: DAYS,
      required: [true, 'Day chahiye'],
    },
    period: {
      type: Number,
      required: [true, 'Period chahiye'],
      min: [1, 'Period 1 se 8 ke beech hona chahiye'],
      max: [8, 'Period 1 se 8 ke beech hona chahiye'],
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

const mongoose = require('mongoose');

const TEACHER_LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected'];

const teacherLeaveSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: [true, 'Please select a teacher.'],
    },
    fromDate: {
      type: Date,
      required: [true, 'From date is required.'],
    },
    toDate: {
      type: Date,
      required: [true, 'To date is required.'],
    },
    reason: {
      type: String,
      required: [true, 'Reason required for leave'],
      trim: true,
    },
    status: {
      type: String,
      enum: TEACHER_LEAVE_STATUSES,
      default: 'Pending',
      required: true,
    },
    appliedBy: {
      type: String,
      trim: true,
      default: 'Teacher',
    },
    approvedBy: {
      type: String,
      trim: true,
      default: '',
    },
    rejectReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'teacher_leaves',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

teacherLeaveSchema.index({ teacherId: 1, fromDate: 1, toDate: 1 });
teacherLeaveSchema.index({ status: 1 });

const TeacherLeave =
  mongoose.models.TeacherLeave || mongoose.model('TeacherLeave', teacherLeaveSchema);

module.exports = {
  TeacherLeave,
  TEACHER_LEAVE_STATUSES,
};

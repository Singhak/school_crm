const mongoose = require('mongoose');

const EXAM_STATUSES = ['Draft', 'Published'];

const examSubjectSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject name is required.'],
      trim: true,
    },
    totalMarks: {
      type: Number,
      required: [true, 'Total marks are required.'],
      validate: {
        validator: (val) => Number.isFinite(val) && val > 0,
        message: 'Total marks must be greater than 0.',
      },
    },
  },
  { _id: false }
);

const examSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Exam name is required.'],
      trim: true,
    },
    className: {
      type: String,
      required: [true, 'Class is required.'],
      trim: true,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required.'],
      default: '2026-27',
      trim: true,
    },
    examDate: {
      type: Date,
      default: null,
    },
    subjects: {
      type: [examSubjectSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'At least one subject is required.',
      },
    },
    status: {
      type: String,
      enum: EXAM_STATUSES,
      default: 'Draft',
      trim: true,
    },
  },
  {
    collection: 'exams',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

examSchema.index({ name: 1, className: 1, academicYear: 1 }, { unique: true });

const Exam = mongoose.models.Exam || mongoose.model('Exam', examSchema);

module.exports = {
  Exam,
  EXAM_STATUSES,
};

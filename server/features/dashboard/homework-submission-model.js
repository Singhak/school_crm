const mongoose = require('mongoose');

const SUBMISSION_STATUSES = ['Submitted', 'Checked'];

const homeworkSubmissionSchema = new mongoose.Schema(
  {
    homeworkId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Homework',
      required: [true, 'Homework ID is required.'],
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID is required.'],
    },
    submitText: {
      type: String,
      required: [true, 'Submission text is required.'],
      trim: true,
    },
    submitLink: {
      type: String,
      default: '',
      trim: true,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: SUBMISSION_STATUSES,
      default: 'Submitted',
      trim: true,
    },
    remark: {
      type: String,
      default: '',
      trim: true,
    },
    marks: {
      type: Number,
      default: null,
    },
  },
  {
    collection: 'homework_submissions',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

homeworkSubmissionSchema.index({ homeworkId: 1, studentId: 1 }, { unique: true });
homeworkSubmissionSchema.index({ homeworkId: 1, status: 1, submittedAt: -1 });

const HomeworkSubmission =
  mongoose.models.HomeworkSubmission ||
  mongoose.model('HomeworkSubmission', homeworkSubmissionSchema);

module.exports = {
  HomeworkSubmission,
  SUBMISSION_STATUSES,
};

const mongoose = require('mongoose');

const marksSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: [true, 'Exam ID is required.'],
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID is required.'],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required.'],
      trim: true,
    },
    marksObtained: {
      type: Number,
      required: [true, 'Marks are required.'],
      validate: {
        validator(val) {
          if (this.isAbsent) {
            return val === -1;
          }
          return Number.isFinite(val) && val >= 0 && val <= this.totalMarks;
        },
        message: 'Marks must be between 0 and total marks.',
      },
    },
    totalMarks: {
      type: Number,
      required: [true, 'Total marks are required.'],
      validate: {
        validator: (val) => Number.isFinite(val) && val > 0,
        message: 'Total marks must be greater than 0.',
      },
    },
    isAbsent: {
      type: Boolean,
      default: false,
    },
    type: {
      type: String,
      enum: ['original', 'correction'],
      default: 'original',
      trim: true,
    },
    linkedMarksId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Marks',
      default: null,
    },
    originalMarks: {
      type: Number,
      default: null,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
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
    enteredBy: {
      type: String,
      default: 'Admin',
      trim: true,
    },
    enteredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'marks',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

marksSchema.index(
  { examId: 1, studentId: 1, subject: 1 },
  { unique: true, partialFilterExpression: { type: 'original' } }
);
marksSchema.index({ examId: 1, studentId: 1, type: 1 });
marksSchema.index({ linkedMarksId: 1 });

const Marks = mongoose.models.Marks || mongoose.model('Marks', marksSchema);

module.exports = {
  Marks,
};

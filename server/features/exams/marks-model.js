const mongoose = require('mongoose');

const marksSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: [true, 'Exam ID chahiye'],
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID chahiye'],
    },
    subject: {
      type: String,
      required: [true, 'Subject chahiye'],
      trim: true,
    },
    marksObtained: {
      type: Number,
      required: [true, 'Marks chahiye'],
      validate: {
        validator(val) {
          if (this.isAbsent) {
            return val === -1;
          }
          return Number.isFinite(val) && val >= 0 && val <= this.totalMarks;
        },
        message: 'Marks 0 se Total Marks ke beech me hone chahiye',
      },
    },
    totalMarks: {
      type: Number,
      required: [true, 'Total Marks chahiye'],
      validate: {
        validator: (val) => Number.isFinite(val) && val > 0,
        message: 'Total Marks 0 se zyada hona chahiye',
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

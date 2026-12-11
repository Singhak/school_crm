const mongoose = require('mongoose');

const HOMEWORK_STATUSES = ['Active', 'Inactive'];
const HOMEWORK_TYPES = ['original', 'correction'];

const homeworkSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
      index: true,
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
    title: {
      type: String,
      required: [true, 'Title and description are required.'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Title and description are required.'],
      trim: true,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date must be in the future.'],
    },
    attachmentLink: {
      type: String,
      default: '',
      trim: true,
    },
    assignedBy: {
      type: String,
      default: 'Teacher',
      trim: true,
    },
    status: {
      type: String,
      enum: HOMEWORK_STATUSES,
      default: 'Active',
      trim: true,
    },
    type: {
      type: String,
      enum: HOMEWORK_TYPES,
      default: 'original',
      trim: true,
    },
    linkedId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Homework',
      default: null,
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
    collection: 'homeworks',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

homeworkSchema.index({ status: 1, dueDate: 1, created_at: -1 });
homeworkSchema.index({ className: 1, subject: 1 });
homeworkSchema.index({ linkedId: 1, type: 1 });

const Homework = mongoose.models.Homework || mongoose.model('Homework', homeworkSchema);

module.exports = {
  Homework,
  HOMEWORK_STATUSES,
  HOMEWORK_TYPES,
};

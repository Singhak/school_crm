const mongoose = require('mongoose');

const HOMEWORK_STATUSES = ['Active', 'Inactive'];

const homeworkSchema = new mongoose.Schema(
  {
    className: {
      type: String,
      required: [true, 'Class required hai'],
      trim: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject required hai'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Title / Description required hai'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Title / Description required hai'],
      trim: true,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due Date aaj se aage honi chahiye'],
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
  },
  {
    collection: 'homeworks',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

homeworkSchema.index({ status: 1, dueDate: 1, created_at: -1 });
homeworkSchema.index({ className: 1, subject: 1 });

const Homework = mongoose.models.Homework || mongoose.model('Homework', homeworkSchema);

module.exports = {
  Homework,
  HOMEWORK_STATUSES,
};

const mongoose = require('mongoose');

const NOTICE_PRIORITIES = ['Normal', 'Important'];
const NOTICE_STATUSES = ['Active', 'Inactive'];

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title / Message required hai'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Title / Message required hai'],
      trim: true,
    },
    className: {
      type: String,
      default: 'All',
      trim: true,
    },
    publishDate: {
      type: Date,
      default: Date.now,
    },
    priority: {
      type: String,
      enum: NOTICE_PRIORITIES,
      default: 'Normal',
      trim: true,
    },
    createdBy: {
      type: String,
      default: 'Admin',
      trim: true,
    },
    status: {
      type: String,
      enum: NOTICE_STATUSES,
      default: 'Active',
      trim: true,
    },
  },
  {
    collection: 'notices',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

noticeSchema.index({ status: 1, priority: 1, publishDate: -1 });
noticeSchema.index({ className: 1 });

const Notice = mongoose.models.Notice || mongoose.model('Notice', noticeSchema);

module.exports = {
  Notice,
  NOTICE_PRIORITIES,
  NOTICE_STATUSES,
};

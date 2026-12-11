const mongoose = require('mongoose');

const NOTICE_PRIORITIES = ['Normal', 'Important'];
const NOTICE_STATUSES = ['Active', 'Inactive'];
const NOTICE_TYPES = ['original', 'correction'];

const noticeSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title and message are required.'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Title and message are required.'],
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
    type: {
      type: String,
      enum: NOTICE_TYPES,
      default: 'original',
      trim: true,
    },
    linkedId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Notice',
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
    collection: 'notices',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

noticeSchema.index({ status: 1, priority: 1, publishDate: -1 });
noticeSchema.index({ className: 1 });
noticeSchema.index({ linkedId: 1, type: 1 });

const Notice = mongoose.models.Notice || mongoose.model('Notice', noticeSchema);

module.exports = {
  Notice,
  NOTICE_PRIORITIES,
  NOTICE_STATUSES,
  NOTICE_TYPES,
};

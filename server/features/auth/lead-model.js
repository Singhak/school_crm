const mongoose = require('mongoose');

const LEAD_STATUSES = ['New', 'Contacted', 'Approved', 'Rejected'];

const leadSchema = new mongoose.Schema(
  {
    schoolName: {
      type: String,
      required: [true, 'School name is required.'],
      trim: true,
    },
    principalName: {
      type: String,
      required: [true, 'Principal name is required.'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required.'],
      trim: true,
      match: [/^\d{10}$/, 'Mobile number must be 10 digits.'],
    },
    city: {
      type: String,
      default: '',
      trim: true,
    },
    studentCount: {
      type: Number,
      default: 0,
      min: [0, 'Student count cannot be negative.'],
    },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: 'New',
      trim: true,
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
    },
  },
  {
    collection: 'leads',
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ mobile: 1 });

const Lead = mongoose.models.Lead || mongoose.model('Lead', leadSchema);

module.exports = { Lead, LEAD_STATUSES };

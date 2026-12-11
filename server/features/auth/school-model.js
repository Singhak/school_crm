const mongoose = require('mongoose');

const SCHOOL_MEDIUMS = ['Hindi', 'English', 'Both'];

const schoolSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'School name is required.'],
      trim: true,
    },
    principalName: {
      type: String,
      default: '',
      trim: true,
    },
    principalMobile: {
      type: String,
      required: [true, 'Principal mobile number is required.'],
      unique: true,
      trim: true,
      match: [/^\d{10}$/, 'Mobile number must be 10 digits.'],
    },
    city: {
      type: String,
      default: '',
      trim: true,
    },
    medium: {
      type: String,
      enum: SCHOOL_MEDIUMS,
      default: 'English',
      trim: true,
    },
    totalStudents: {
      type: Number,
      default: 0,
      min: [0, 'Total students cannot be negative.'],
    },
    onboardingToken: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    onboardingTokenExpiry: {
      type: Date,
      required: true,
    },
    onboardingComplete: {
      type: Boolean,
      default: false,
    },
    onboardingStep: {
      type: Number,
      default: 1,
      min: 1,
      max: 4,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
    createdBy: {
      type: String,
      default: 'SuperAdmin',
      trim: true,
    },
  },
  {
    collection: 'schools',
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

const School = mongoose.models.School || mongoose.model('School', schoolSchema);

module.exports = { School, SCHOOL_MEDIUMS };

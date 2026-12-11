const mongoose = require('mongoose');

const OTP_PURPOSES = ['Login', 'Onboarding'];
const OTP_STATUSES = ['Pending', 'Verified', 'Expired', 'Blocked'];

const otpSchema = new mongoose.Schema(
  {
    mobile: {
      type: String,
      required: [true, 'Mobile number is required.'],
      trim: true,
      match: [/^\d{10}$/, 'Mobile number must be 10 digits.'],
    },
    otpHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    blockedUntil: {
      type: Date,
      default: null,
    },
    purpose: {
      type: String,
      enum: OTP_PURPOSES,
      default: 'Onboarding',
    },
    status: {
      type: String,
      enum: OTP_STATUSES,
      default: 'Pending',
    },
  },
  {
    collection: 'otps',
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

otpSchema.index({ mobile: 1, purpose: 1, createdAt: -1 });

const Otp = mongoose.models.Otp || mongoose.model('Otp', otpSchema);

module.exports = { Otp, OTP_PURPOSES, OTP_STATUSES };

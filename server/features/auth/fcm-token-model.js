const mongoose = require('mongoose');

const fcmTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required.'],
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
    },
    token: {
      type: String,
      required: [true, 'FCM token is required.'],
      trim: true,
    },
    deviceInfo: {
      type: String,
      default: 'PWA',
      trim: true,
    },
    isPwa: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'fcm_tokens',
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

fcmTokenSchema.index({ userId: 1, token: 1 }, { unique: true });

const FcmToken =
  mongoose.models.FcmToken || mongoose.model('FcmToken', fcmTokenSchema);

module.exports = { FcmToken };

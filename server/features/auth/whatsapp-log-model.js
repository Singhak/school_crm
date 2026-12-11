const mongoose = require('mongoose');

const whatsappLogSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['OnboardingLink'],
      default: 'OnboardingLink',
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    channel: {
      type: String,
      default: 'WhatsApp',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Sent', 'Failed'],
      default: 'Sent',
      trim: true,
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
    sentBy: {
      type: String,
      default: 'SuperAdmin',
      trim: true,
    },
  },
  {
    collection: 'whatsapp_logs',
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

whatsappLogSchema.index({ schoolId: 1, sentAt: -1 });

const WhatsAppLog =
  mongoose.models.WhatsAppLog || mongoose.model('WhatsAppLog', whatsappLogSchema);

module.exports = { WhatsAppLog };

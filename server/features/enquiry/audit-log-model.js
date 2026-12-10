const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    user_id: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      required: true,
      enum: ['enquiry_created', 'enquiry_followup_updated', 'enquiry_converted', 'student_created'],
    },
    table_name: {
      type: String,
      required: true,
      trim: true,
    },
    record_id: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    collection: 'audit_logs',
    timestamps: { createdAt: 'created_at', updatedAt: false },
  }
);

const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);

module.exports = { AuditLog };

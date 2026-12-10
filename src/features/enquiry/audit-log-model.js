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
      enum: ['enquiry_created', 'enquiry_converted', 'student_created'],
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
    warning: {
      type: String,
      default: '',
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

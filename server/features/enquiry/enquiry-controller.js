const { Enquiry } = require('./enquiry-model');
const { AuditLog } = require('./audit-log-model');
const {
  validateEnquiryInput,
  validateFollowupInput,
  getLocalDateString,
  getUtcDayBounds,
} = require('./enquiry-validator');

const TERMINAL_STATUSES = ['admitted', 'lost', 'rejected', 'not_interested'];

function createEnquiryController({ EnquiryModel = Enquiry, AuditLogModel = AuditLog } = {}) {
  async function createEnquiry(req, res) {
    try {
      const { valid, errors, sanitized } = validateEnquiryInput(req.body);
      if (!valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const enquiry = await EnquiryModel.create({
        ...sanitized,
        status: 'new',
        assigned_to: req.user && req.user.id ? String(req.user.id) : '',
      });

      await AuditLogModel.create({
        user_id: req.user && req.user.id ? String(req.user.id) : 'system',
        action: 'enquiry_created',
        table_name: 'enquiries',
        record_id: String(enquiry._id || enquiry.id),
      });

      return res.status(201).json({
        success: true,
        data: enquiry,
        message: 'Enquiry save ho gayi',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Enquiry save karne me error aaya',
        },
      });
    }
  }

  async function listEnquiries(req, res) {
    try {
      const { status, search, followup } = req.query || {};
      const filter = {};

      if (status && typeof status === 'string' && status.trim()) {
        const normalizedStatus = status.trim().toLowerCase();
        if (normalizedStatus === 'rejected') {
          filter.status = { $in: ['rejected', 'lost', 'not_interested'] };
        } else {
          filter.status = normalizedStatus;
        }
      }

      if (followup && typeof followup === 'string' && followup.trim()) {
        const mode = followup.trim().toLowerCase();
        const todayStr = getLocalDateString(new Date());
        const { start: startOfToday, end: endOfToday } = getUtcDayBounds(todayStr);

        if (mode === 'today') {
          filter.followup_date = { $gte: startOfToday, $lte: endOfToday };
          if (!filter.status) {
            filter.status = { $nin: TERMINAL_STATUSES };
          }
        } else if (mode === 'overdue') {
          filter.followup_date = { $lt: startOfToday, $ne: null };
          if (!filter.status) {
            filter.status = { $nin: TERMINAL_STATUSES };
          }
        } else if (mode === 'upcoming') {
          filter.followup_date = { $gt: endOfToday };
          if (!filter.status) {
            filter.status = { $nin: TERMINAL_STATUSES };
          }
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(mode)) {
          const { start, end } = getUtcDayBounds(mode);
          filter.followup_date = { $gte: start, $lte: end };
        }
      }

      if (search && typeof search === 'string' && search.trim()) {
        const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [
          { student_name: regex },
          { parent_name: regex },
          { mobile: regex },
          { class_seeking: regex },
        ];
      }

      const enquiries = await EnquiryModel.find(filter).sort({ created_at: -1 });

      return res.status(200).json({
        success: true,
        data: enquiries,
        message: 'Enquiry list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Enquiry list lane me error aaya',
        },
      });
    }
  }

  async function getEnquiryById(req, res) {
    try {
      const { id } = req.params;
      const enquiry = await EnquiryModel.findById(id);

      if (!enquiry) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Enquiry nahi mili',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: enquiry,
        message: 'Enquiry detail',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Enquiry ID sahi nahi hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Enquiry detail lane me error aaya',
        },
      });
    }
  }

  async function updateFollowup(req, res) {
    try {
      const { id } = req.params;
      const { valid, errors, sanitized } = validateFollowupInput(req.body);
      if (!valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const existing = await EnquiryModel.findById(id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Enquiry nahi mili',
          },
        });
      }

      const updates = {
        followup_remark: sanitized.followup_remark,
        status: sanitized.status || (existing.status === 'new' ? 'followup' : existing.status),
      };

      if (sanitized.next_followup_date) {
        updates.next_followup_date = sanitized.next_followup_date;
        updates.followup_date = sanitized.next_followup_date;
      }

      if (sanitized.lost_reason) {
        updates.lost_reason = sanitized.lost_reason;
      }

      if (sanitized.assigned_to !== undefined) {
        updates.assigned_to = sanitized.assigned_to;
      }

      const updated = await EnquiryModel.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      );

      await AuditLogModel.create({
        user_id: req.user && req.user.id ? String(req.user.id) : 'system',
        action: 'enquiry_followup_updated',
        table_name: 'enquiries',
        record_id: String(updated._id || updated.id),
      });

      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Follow-up update ho gaya',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Enquiry ID sahi nahi hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Follow-up update karne me error aaya',
        },
      });
    }
  }

  return {
    createEnquiry,
    listEnquiries,
    getEnquiryById,
    updateFollowup,
  };
}

module.exports = { createEnquiryController };

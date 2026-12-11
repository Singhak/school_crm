const { Enquiry } = require('./enquiry-model');
const { AuditLog } = require('./audit-log-model');
const {
  validateEnquiryInput,
  validateFollowupInput,
  getLocalDateString,
  getUtcDayBounds,
} = require('./enquiry-validator');
const { getEnquiryCounts, filterEnquiriesByKey } = require('../../utils/enquiryCounts');
const { applySchoolFilter, withSchoolId } = require('../../middlewares/school-scope');
const { paginateArray } = require('../../utils/pagination');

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

      const enquiry = await EnquiryModel.create(
        withSchoolId(
          {
            ...sanitized,
            status: 'new',
            assigned_to: req.user && req.user.id ? String(req.user.id) : '',
          },
          req
        )
      );

      await AuditLogModel.create({
        user_id: req.user && req.user.id ? String(req.user.id) : 'system',
        action: 'enquiry_created',
        table_name: 'enquiries',
        record_id: String(enquiry._id || enquiry.id),
      });

      return res.status(201).json({
        success: true,
        data: enquiry,
        message: 'Enquiry saved successfully.',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to save enquiry.',
        },
      });
    }
  }

  async function listEnquiries(req, res) {
    try {
      const { status, search, followup, filter: filterKey } = req.query || {};
      const mongoFilter = {};

      if (status && typeof status === 'string' && status.trim()) {
        const normalizedStatus = status.trim().toLowerCase();
        if (normalizedStatus === 'rejected') {
          mongoFilter.status = { $in: ['rejected', 'lost', 'not_interested'] };
        } else {
          mongoFilter.status = normalizedStatus;
        }
      }

      if (followup && typeof followup === 'string' && followup.trim()) {
        const mode = followup.trim().toLowerCase();
        const todayStr = getLocalDateString(new Date());
        const { start: startOfToday, end: endOfToday } = getUtcDayBounds(todayStr);

        if (mode === 'today') {
          mongoFilter.followup_date = { $gte: startOfToday, $lte: endOfToday };
          if (!mongoFilter.status) {
            mongoFilter.status = { $nin: TERMINAL_STATUSES };
          }
        } else if (mode === 'overdue') {
          mongoFilter.followup_date = { $lt: startOfToday, $ne: null };
          if (!mongoFilter.status) {
            mongoFilter.status = { $nin: TERMINAL_STATUSES };
          }
        } else if (mode === 'upcoming') {
          mongoFilter.followup_date = { $gt: endOfToday };
          if (!mongoFilter.status) {
            mongoFilter.status = { $nin: TERMINAL_STATUSES };
          }
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(mode)) {
          const { start, end } = getUtcDayBounds(mode);
          mongoFilter.followup_date = { $gte: start, $lte: end };
        }
      }

      if (search && typeof search === 'string' && search.trim()) {
        const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        mongoFilter.$or = [
          { student_name: regex },
          { parent_name: regex },
          { mobile: regex },
          { class_seeking: regex },
        ];
      }

      const [allEnquiries, matchedEnquiries] = await Promise.all([
        EnquiryModel.find(applySchoolFilter({}, req)).sort({ created_at: -1 }),
        EnquiryModel.find(applySchoolFilter(mongoFilter, req)).sort({ created_at: -1 }),
      ]);

      const counts = getEnquiryCounts(allEnquiries);
      const enquiries = filterKey
        ? filterEnquiriesByKey(matchedEnquiries, filterKey)
        : matchedEnquiries;
      const { data, pagination } = paginateArray(enquiries, req.query);

      return res.status(200).json({
        success: true,
        data,
        counts,
        pagination,
        message: 'Enquiry list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to load enquiries.',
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
            message: 'Enquiry not found.',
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
            message: 'Invalid enquiry ID.',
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
            message: 'Enquiry not found.',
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
        message: 'Follow-up updated successfully.',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Invalid enquiry ID.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to update follow-up.',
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

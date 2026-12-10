const { Enquiry } = require('./enquiry-model');
const { AuditLog } = require('./audit-log-model');
const { validateEnquiryInput } = require('./enquiry-validator');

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

      const existingEnquiry = await EnquiryModel.findOne({ mobile: sanitized.mobile });
      const confirmDuplicate = Boolean(req.body && req.body.confirm_duplicate === true);

      if (existingEnquiry && !confirmDuplicate) {
        return res.status(409).json({
          success: false,
          warning: true,
          error: {
            code: 'DUPLICATE_MOBILE_WARNING',
            message: 'Ye no pehle se hai, phir bhi banana hai kya?',
          },
        });
      }

      const duplicateWarning = existingEnquiry ? 'Ye no pehle se hai' : '';
      if (duplicateWarning) {
        console.warn(`[DUPLICATE_MOBILE_WARNING] mobile=${sanitized.mobile}`);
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
        warning: duplicateWarning,
      });

      const responseBody = {
        success: true,
        data: enquiry,
        message: 'Enquiry save ho gayi',
      };
      if (duplicateWarning) {
        responseBody.warning = duplicateWarning;
      }

      return res.status(201).json(responseBody);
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
      const { status, search } = req.query || {};
      const filter = {};

      if (status && typeof status === 'string' && status.trim()) {
        filter.status = status.trim();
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

  return {
    createEnquiry,
    listEnquiries,
  };
}

module.exports = { createEnquiryController };

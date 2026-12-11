const crypto = require('crypto');
const mongoose = require('mongoose');
const { Lead, LEAD_STATUSES } = require('./lead-model');
const { School, SCHOOL_MEDIUMS } = require('./school-model');
const { WhatsAppLog } = require('./whatsapp-log-model');
const { paginateModelQuery } = require('../../utils/pagination');

const ONBOARDING_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function normalizeMobile(value) {
  return String(value || '').replace(/\D/g, '').trim();
}

function buildOnboardingWhatsAppMessage(recipientName, onboardingLink) {
  return [
    `Hello ${recipientName},`,
    `Your School CRM onboarding link is ready: ${onboardingLink}`,
    'This link is valid for 24 hours. Please verify with OTP to continue.',
    '- School CRM Team',
  ].join('\n');
}

function sendValidationError(res, message, code = 'VALIDATION_ERROR') {
  return res.status(400).json({
    success: false,
    message,
    error: { code, message },
  });
}

async function createLead(req, res) {
  try {
    const body = req.body || {};
    const schoolName = String(body.schoolName || '').trim();
    const principalName = String(body.principalName || '').trim();
    const mobile = normalizeMobile(body.mobile);
    const city = String(body.city || '').trim();
    const rawCount = body.studentCount;
    const studentCount =
      rawCount === undefined || rawCount === null || rawCount === '' ? 0 : Number(rawCount);

    if (!schoolName || !principalName || !mobile) {
      return sendValidationError(
        res,
        'School name, principal name, and mobile number are required.'
      );
    }

    if (!/^\d{10}$/.test(mobile)) {
      return sendValidationError(res, 'Mobile number must be 10 digits.');
    }

    if (!Number.isFinite(studentCount) || studentCount < 0) {
      return sendValidationError(res, 'Student count must be a valid non-negative number.');
    }

    const lead = await Lead.create({
      schoolName,
      principalName,
      mobile,
      city,
      studentCount: Math.floor(studentCount),
      status: 'New',
    });

    return res.status(201).json({
      success: true,
      message: 'Demo request received. We will contact you soon.',
      data: lead,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Unable to save demo request. Please try again.',
      error: { code: 'SERVER_ERROR', message: err.message },
    });
  }
}

async function listLeads(req, res) {
  try {
    const { status, search } = req.query || {};
    const filter = {};

    if (status && status !== 'All') {
      if (!LEAD_STATUSES.includes(status)) {
        return sendValidationError(res, 'Invalid lead status filter.');
      }
      filter.status = status;
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [
        { schoolName: regex },
        { principalName: regex },
        { mobile: regex },
        { city: regex },
      ];
    }

    const [{ data: leads, pagination }, statusCounts] = await Promise.all([
      paginateModelQuery(Lead, filter, req.query, { sort: { createdAt: -1 }, lean: true }),
      Lead.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const stats = {
      total: 0,
      New: 0,
      Contacted: 0,
      Approved: 0,
      Rejected: 0,
    };
    for (const item of statusCounts) {
      if (item && item._id && Object.prototype.hasOwnProperty.call(stats, item._id)) {
        stats[item._id] = item.count;
      }
      stats.total += item ? item.count : 0;
    }

    return res.json({
      success: true,
      data: {
        leads,
        stats,
        pagination,
      },
      pagination,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Unable to load leads. Please try again.',
      error: { code: 'SERVER_ERROR', message: err.message },
    });
  }
}

async function updateLeadStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendValidationError(res, 'Invalid lead ID.');
    }

    if (!LEAD_STATUSES.includes(status)) {
      return sendValidationError(res, 'Invalid lead status.');
    }

    const updated = await Lead.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
        error: { code: 'NOT_FOUND', message: 'Lead not found.' },
      });
    }

    return res.json({
      success: true,
      message: 'Lead status updated successfully.',
      data: updated,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Unable to update lead status. Please try again.',
      error: { code: 'SERVER_ERROR', message: err.message },
    });
  }
}

async function createSchool(req, res) {
  try {
    const body = req.body || {};
    const leadId = body.leadId || null;
    const name = String(body.name || body.schoolName || '').trim();
    const principalName = String(body.principalName || '').trim();
    const mobile = normalizeMobile(body.mobile || body.principalMobile);
    const city = String(body.city || '').trim();
    const medium = SCHOOL_MEDIUMS.includes(body.medium) ? body.medium : 'English';
    const rawStudents = body.totalStudents ?? body.studentCount ?? 0;
    const totalStudents = Number.isFinite(Number(rawStudents))
      ? Math.max(0, Math.floor(Number(rawStudents)))
      : 0;

    if (!name || !mobile) {
      return sendValidationError(res, 'School name and principal mobile number are required.');
    }

    if (!/^\d{10}$/.test(mobile)) {
      return sendValidationError(res, 'Mobile number must be 10 digits.');
    }

    if (leadId && !mongoose.Types.ObjectId.isValid(leadId)) {
      return sendValidationError(res, 'Invalid lead ID.');
    }

    const existingSchool = await School.findOne({ principalMobile: mobile }).lean();
    if (existingSchool) {
      return res.status(409).json({
        success: false,
        message: 'A school with this mobile number already exists.',
        error: {
          code: 'DUPLICATE_MOBILE',
          message: 'A school with this mobile number already exists.',
        },
      });
    }

    const onboardingToken = crypto.randomBytes(24).toString('hex');
    const onboardingTokenExpiry = new Date(Date.now() + ONBOARDING_TOKEN_TTL_MS);
    const createdBy =
      (req.user && (req.user.email || req.user.name || req.user.id)) || 'SuperAdmin';

    const school = await School.create({
      name,
      principalName,
      principalMobile: mobile,
      city,
      medium,
      totalStudents,
      onboardingToken,
      onboardingTokenExpiry,
      onboardingComplete: false,
      onboardingStep: 1,
      leadId: leadId || null,
      createdBy,
    });

    if (leadId) {
      await Lead.findByIdAndUpdate(leadId, {
        status: 'Approved',
        schoolId: school._id,
      });
    }

    const clientBase = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
    const onboardingLink = `${clientBase}/onboarding?token=${onboardingToken}`;
    const whatsappMessage = buildOnboardingWhatsAppMessage(
      principalName || name,
      onboardingLink
    );

    const whatsappLog = await WhatsAppLog.create({
      type: 'OnboardingLink',
      schoolId: school._id,
      mobile,
      message: whatsappMessage,
      channel: 'WhatsApp',
      status: 'Sent',
      sentBy: createdBy,
    });

    console.log(`[WhatsApp Onboarding Link] To: ${mobile}\n${whatsappMessage}`);

    return res.status(201).json({
      success: true,
      message: 'School created and onboarding link sent.',
      data: {
        school,
        onboardingLink,
        whatsappLog,
      },
    });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A school with this mobile number already exists.',
        error: {
          code: 'DUPLICATE_MOBILE',
          message: 'A school with this mobile number already exists.',
        },
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Unable to create school. Please try again.',
      error: { code: 'SERVER_ERROR', message: err.message },
    });
  }
}

async function listSchools(req, res) {
  try {
    const { data: schools, pagination } = await paginateModelQuery(School, {}, req.query, {
      sort: { createdAt: -1 },
      lean: true,
    });
    return res.json({
      success: true,
      data: schools,
      pagination,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Unable to load schools. Please try again.',
      error: { code: 'SERVER_ERROR', message: err.message },
    });
  }
}

module.exports = {
  createLead,
  listLeads,
  updateLeadStatus,
  createSchool,
  listSchools,
};

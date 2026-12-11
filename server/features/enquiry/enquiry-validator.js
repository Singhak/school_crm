const { ENQUIRY_SOURCES, ENQUIRY_GENDERS, ENQUIRY_STATUSES } = require('./enquiry-model');

const TEN_DIGIT_REGEX = /^\d{10}$/;

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateEnquiryInput(payload = {}) {
  const errors = [];

  const student_name = cleanString(payload.student_name);
  const class_seeking = cleanString(payload.class_seeking);
  const parent_name = cleanString(payload.parent_name);
  const mobile = cleanString(payload.mobile);
  const whatsapp_no = cleanString(payload.whatsapp_no);
  const source = cleanString(payload.source);
  const gender = cleanString(payload.gender);
  const previous_school = cleanString(payload.previous_school);
  const address = cleanString(payload.address);
  const remark = cleanString(payload.remark);
  const dobRaw = cleanString(payload.dob);
  const followupDateRaw = cleanString(payload.followup_date);

  if (!student_name) errors.push('Student name is required.');
  if (!class_seeking) errors.push('Class seeking is required.');
  if (!parent_name) errors.push('Parent name is required.');

  if (!mobile) {
    errors.push('Mobile number is required.');
  } else if (!TEN_DIGIT_REGEX.test(mobile)) {
    errors.push('Mobile number must be 10 digits.');
  }

  if (whatsapp_no && !TEN_DIGIT_REGEX.test(whatsapp_no)) {
    errors.push('WhatsApp number must be 10 digits.');
  }

  if (!source) {
    errors.push('Source is required.');
  } else if (!ENQUIRY_SOURCES.includes(source)) {
    errors.push('Invalid source.');
  }

  if (gender && !ENQUIRY_GENDERS.includes(gender)) {
    errors.push('Invalid gender.');
  }

  let dob = null;
  if (dobRaw) {
    const parsedDob = new Date(dobRaw);
    if (Number.isNaN(parsedDob.getTime())) {
      errors.push('Invalid date of birth format.');
    } else {
      dob = parsedDob;
    }
  }

  // Follow-up Date ka mandatory/past-date rule agle task (TASK-101-2) me hai.
  // Is task me agar date di gayi hai to save hogi.
  let followup_date = null;
  if (followupDateRaw) {
    const parsedFollowup = new Date(followupDateRaw);
    if (Number.isNaN(parsedFollowup.getTime())) {
      errors.push('Invalid follow-up date format.');
    } else {
      followup_date = parsedFollowup;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      student_name,
      dob,
      gender,
      class_seeking,
      parent_name,
      mobile,
      whatsapp_no,
      source,
      previous_school,
      address,
      remark,
      followup_date,
    },
  };
}

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getUtcDayBounds(dateStr) {
  const start = new Date(`${dateStr}T00:00:00.000Z`);
  const end = new Date(`${dateStr}T23:59:59.999Z`);
  return { start, end };
}

function validateFollowupInput(payload = {}, { now = new Date() } = {}) {
  const errors = [];

  const rawRemark =
    payload.followup_remark !== undefined
      ? payload.followup_remark
      : payload.followUpRemark !== undefined
        ? payload.followUpRemark
        : payload.remark;
  const followup_remark = cleanString(rawRemark);

  if (!followup_remark) {
    errors.push('Follow-up remark is required.');
  }

  const rawStatus = payload.status !== undefined ? cleanString(payload.status) : '';
  if (rawStatus && !ENQUIRY_STATUSES.includes(rawStatus)) {
    errors.push('Invalid status.');
  }

  const rawLostReason =
    payload.lost_reason !== undefined ? payload.lost_reason : payload.lostReason;
  const lost_reason = cleanString(rawLostReason);
  if ((rawStatus === 'lost' || rawStatus === 'rejected') && !lost_reason) {
    errors.push('Lost reason is required.');
  }

  const rawNextDate =
    payload.next_followup_date !== undefined
      ? payload.next_followup_date
      : payload.nextFollowUpDate !== undefined
        ? payload.nextFollowUpDate
        : payload.followup_date !== undefined
          ? payload.followup_date
          : payload.followUpDate;
  const nextDateStr = cleanString(rawNextDate);

  let next_followup_date = null;
  if (nextDateStr) {
    const parsed = new Date(nextDateStr);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('Invalid next follow-up date format.');
    } else {
      const todayStr = getLocalDateString(now);
      const { start: startOfToday } = getUtcDayBounds(todayStr);
      if (parsed < startOfToday) {
        errors.push('Follow-up date cannot be in the past.');
      } else {
        next_followup_date = parsed;
      }
    }
  }

  const rawAssignedTo =
    payload.assigned_to !== undefined ? payload.assigned_to : payload.assignedTo;
  const assigned_to = rawAssignedTo !== undefined ? cleanString(rawAssignedTo) : undefined;

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      followup_remark,
      status: rawStatus || undefined,
      lost_reason: lost_reason || undefined,
      next_followup_date,
      assigned_to,
    },
  };
}

module.exports = {
  validateEnquiryInput,
  validateFollowupInput,
  getLocalDateString,
  getUtcDayBounds,
  TEN_DIGIT_REGEX,
};

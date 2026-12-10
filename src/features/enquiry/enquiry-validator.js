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

  if (!student_name) errors.push('Student Naam chahiye');
  if (!class_seeking) errors.push('Class Seeking chahiye');
  if (!parent_name) errors.push('Parent Naam chahiye');

  if (!mobile) {
    errors.push('Mobile chahiye');
  } else if (!TEN_DIGIT_REGEX.test(mobile)) {
    errors.push('Mobile 10 digit ka hona chahiye');
  }

  if (whatsapp_no && !TEN_DIGIT_REGEX.test(whatsapp_no)) {
    errors.push('WhatsApp No 10 digit ka hona chahiye');
  }

  if (!source) {
    errors.push('Source chahiye');
  } else if (!ENQUIRY_SOURCES.includes(source)) {
    errors.push('Source sahi nahi hai');
  }

  if (gender && !ENQUIRY_GENDERS.includes(gender)) {
    errors.push('Gender sahi nahi hai');
  }

  let dob = null;
  if (dobRaw) {
    const parsedDob = new Date(dobRaw);
    if (Number.isNaN(parsedDob.getTime())) {
      errors.push('DOB sahi format me nahi hai');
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
      errors.push('Follow-up Date sahi format me nahi hai');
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
    errors.push('Follow-up Remark chahiye');
  }

  const rawStatus = payload.status !== undefined ? cleanString(payload.status) : '';
  if (rawStatus && !ENQUIRY_STATUSES.includes(rawStatus)) {
    errors.push('Status sahi nahi hai');
  }

  const rawLostReason =
    payload.lost_reason !== undefined ? payload.lost_reason : payload.lostReason;
  const lost_reason = cleanString(rawLostReason);
  if ((rawStatus === 'lost' || rawStatus === 'rejected') && !lost_reason) {
    errors.push('Lost Reason chahiye');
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
      errors.push('Next Follow-up Date sahi format me nahi hai');
    } else {
      const todayStr = getLocalDateString(now);
      const { start: startOfToday } = getUtcDayBounds(todayStr);
      if (parsed < startOfToday) {
        errors.push('Follow-up Date aaj se pehle ki nahi ho sakti');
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

const { ENQUIRY_SOURCES, ENQUIRY_GENDERS } = require('./enquiry-model');

const TEN_DIGIT_REGEX = /^\d{10}$/;

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

  let followup_date = null;
  if (!followupDateRaw) {
    errors.push('Follow-up Date chahiye');
  } else {
    const parsedFollowup = new Date(followupDateRaw);
    if (Number.isNaN(parsedFollowup.getTime())) {
      errors.push('Follow-up Date sahi format me nahi hai');
    } else {
      const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(followupDateRaw)
        ? followupDateRaw
        : parsedFollowup.toISOString().slice(0, 10);
      if (dateOnly < getTodayDateString()) {
        errors.push('Follow-up Date aaj se pehle ki nahi ho sakti');
      } else {
        followup_date = parsedFollowup;
      }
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

module.exports = {
  validateEnquiryInput,
  TEN_DIGIT_REGEX,
};

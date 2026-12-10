const { STUDENT_STATUSES, STUDENT_GENDERS } = require('./student-model');

function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function validateStudentQuery(query = {}) {
  const errors = [];
  const search = cleanString(query.search);
  const className = cleanString(query.class_name);
  const section = cleanString(query.section);
  const rawStatus = cleanString(query.status).toLowerCase();

  if (rawStatus && !STUDENT_STATUSES.includes(rawStatus)) {
    errors.push('Status active ya inactive hona chahiye');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      search,
      class_name: className,
      section,
      status: rawStatus,
    },
  };
}

function validateStudentInput(body = {}) {
  const errors = [];
  const studentName = cleanString(body.student_name);
  const parentName = cleanString(body.parent_name);
  const mobile = cleanString(body.mobile);
  const className = cleanString(body.class_name);
  const section = cleanString(body.section);
  const gender = cleanString(body.gender);
  const status = cleanString(body.status).toLowerCase() || 'active';

  if (!studentName) errors.push('Student Naam chahiye');
  if (!parentName) errors.push('Parent Naam chahiye');
  if (!mobile || !/^\d{10}$/.test(mobile)) errors.push('Mobile 10 digit ka hona chahiye');
  if (!className) errors.push('Class chahiye');
  if (!section) errors.push('Section chahiye');
  if (gender && !STUDENT_GENDERS.includes(gender)) errors.push('Gender sahi nahi hai');
  if (!STUDENT_STATUSES.includes(status)) errors.push('Status active ya inactive hona chahiye');

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      student_name: studentName,
      parent_name: parentName,
      mobile,
      class_name: className,
      section,
      gender,
      status,
      roll_no: cleanString(body.roll_no),
      guardian_name: cleanString(body.guardian_name),
      address: cleanString(body.address),
      category: cleanString(body.category),
      blood_group: cleanString(body.blood_group),
    },
  };
}

module.exports = {
  validateStudentQuery,
  validateStudentInput,
};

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
    errors.push('Status must be active or inactive.');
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

  if (!studentName) errors.push('Student name is required.');
  if (!parentName) errors.push('Parent name is required.');
  if (!mobile || !/^\d{10}$/.test(mobile)) errors.push('Mobile number must be 10 digits.');
  if (!className) errors.push('Class is required.');
  if (!section) errors.push('Section is required.');
  if (gender && !STUDENT_GENDERS.includes(gender)) errors.push('Invalid gender.');
  if (!STUDENT_STATUSES.includes(status)) errors.push('Status must be active or inactive.');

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

function validateStudentUpdate(body = {}) {
  const errors = [];
  const studentName = cleanString(body.student_name);
  const mobile = cleanString(body.mobile);
  const className = cleanString(body.class_name);
  const section = cleanString(body.section);
  const address = cleanString(body.address);
  const hasParentName = Object.prototype.hasOwnProperty.call(body, 'parent_name');
  const parentName = cleanString(body.parent_name);
  const hasStatus = Object.prototype.hasOwnProperty.call(body, 'status');
  const status = cleanString(body.status).toLowerCase();

  if (!studentName) errors.push('Student name is required.');
  if (!className) errors.push('Class is required.');
  if (!section) errors.push('Section is required.');
  if (!mobile || !/^\d{10}$/.test(mobile)) errors.push('Mobile number must be 10 digits.');
  if (hasParentName && !parentName) errors.push('Parent name is required.');
  if (hasStatus && !STUDENT_STATUSES.includes(status)) {
    errors.push('Status must be active or inactive.');
  }

  const sanitized = {
    student_name: studentName,
    class_name: className,
    section,
    mobile,
    address,
  };

  if (hasParentName) sanitized.parent_name = parentName;
  if (Object.prototype.hasOwnProperty.call(body, 'guardian_name')) {
    sanitized.guardian_name = cleanString(body.guardian_name);
  }
  if (Object.prototype.hasOwnProperty.call(body, 'roll_no')) {
    sanitized.roll_no = cleanString(body.roll_no);
  }
  if (hasStatus) sanitized.status = status;

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

module.exports = {
  validateStudentQuery,
  validateStudentInput,
  validateStudentUpdate,
};

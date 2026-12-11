function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function validateAdmissionInput(body = {}, enquiry = null) {
  const errors = [];

  const className = cleanString(body.class_name || body.class) || cleanString(enquiry && enquiry.class_seeking);
  const section = cleanString(body.section);
  const rollNo = cleanString(body.roll_no);
  const feePlan = cleanString(body.fee_plan);
  const guardianName = cleanString(body.guardian_name);
  const address = cleanString(body.address) || cleanString(enquiry && enquiry.address);
  const category = cleanString(body.category);
  const bloodGroup = cleanString(body.blood_group);

  const studentName = cleanString(body.student_name) || cleanString(enquiry && enquiry.student_name);
  const parentName = cleanString(body.parent_name) || cleanString(enquiry && enquiry.parent_name);
  const mobile = cleanString(body.mobile) || cleanString(enquiry && enquiry.mobile);
  const gender = cleanString(body.gender) || cleanString(enquiry && enquiry.gender);

  let dob = null;
  const rawDob = body.dob !== undefined && body.dob !== '' ? body.dob : enquiry && enquiry.dob;
  if (rawDob) {
    const parsedDob = new Date(rawDob);
    if (Number.isNaN(parsedDob.getTime())) {
      errors.push('Invalid date of birth format.');
    } else {
      dob = parsedDob;
    }
  }

  let admissionDate = new Date();
  if (body.admission_date !== undefined && body.admission_date !== null && body.admission_date !== '') {
    const parsedAdmissionDate = new Date(body.admission_date);
    if (Number.isNaN(parsedAdmissionDate.getTime())) {
      errors.push('Invalid admission date format.');
    } else {
      admissionDate = parsedAdmissionDate;
    }
  }

  if (!className) {
    errors.push('Class is required.');
  }

  if (!section) {
    errors.push('Section is required.');
  }

  if (!studentName) {
    errors.push('Student name is required.');
  }

  if (!parentName) {
    errors.push('Parent name is required.');
  }

  if (!mobile || !/^\d{10}$/.test(mobile)) {
    errors.push('Mobile number must be 10 digits.');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      class_name: className,
      section,
      roll_no: rollNo,
      admission_date: admissionDate,
      fee_plan: feePlan,
      guardian_name: guardianName,
      address,
      category,
      blood_group: bloodGroup,
      student_name: studentName,
      parent_name: parentName,
      mobile,
      gender,
      dob,
    },
  };
}

module.exports = {
  validateAdmissionInput,
};

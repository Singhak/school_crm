const { TEACHER_STATUSES } = require('./teacher-model');

function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function normalizeStatus(raw) {
  const val = cleanString(raw).toLowerCase();
  if (!val) return '';
  if (val === 'active') return 'Active';
  if (val === 'inactive') return 'Inactive';
  return null;
}

function normalizeSubjects(raw) {
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((s) => cleanString(String(s || ''))).filter(Boolean))];
  }
  if (typeof raw === 'string') {
    return [...new Set(raw.split(',').map((s) => s.trim()).filter(Boolean))];
  }
  return [];
}

function validateTeacherQuery(query = {}) {
  const errors = [];
  const search = cleanString(query.search);
  const subject = cleanString(query.subject);
  const status = normalizeStatus(query.status);

  if (query.status !== undefined && cleanString(query.status) !== '' && status === null) {
    errors.push('Status Active ya Inactive hona chahiye');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      search,
      subject,
      status: status || '',
    },
  };
}

function validateTeacherCreate(body = {}) {
  const errors = [];
  const name = cleanString(body.name);
  const mobile = cleanString(body.mobile);
  const subjects = normalizeSubjects(body.subjects);
  const qualification = cleanString(body.qualification);
  const rawStatus = cleanString(body.status);
  const status = rawStatus ? normalizeStatus(rawStatus) : 'Active';

  if (!name) {
    errors.push('Teacher Naam chahiye');
  }
  if (!mobile || !/^\d{10}$/.test(mobile)) {
    errors.push('Mobile 10 digit ka hona chahiye');
  }
  if (status === null || !TEACHER_STATUSES.includes(status)) {
    errors.push('Status Active ya Inactive hona chahiye');
  }

  let joiningDate = new Date();
  if (body.joiningDate !== undefined && body.joiningDate !== null && cleanString(String(body.joiningDate)) !== '') {
    const parsed = new Date(body.joiningDate);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('Joining Date sahi nahi hai');
    } else {
      joiningDate = parsed;
    }
  }

  let salary = null;
  if (body.salary !== undefined && body.salary !== null && String(body.salary).trim() !== '') {
    const num = Number(body.salary);
    if (!Number.isFinite(num) || num < 0) {
      errors.push('Salary valid number honi chahiye');
    } else {
      salary = num;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      name,
      mobile,
      subjects,
      qualification,
      joiningDate,
      status: status || 'Active',
      salary,
    },
  };
}

function validateTeacherUpdate(body = {}) {
  const errors = [];
  const sanitized = {};

  if (Object.prototype.hasOwnProperty.call(body, 'name')) {
    const name = cleanString(body.name);
    if (!name) {
      errors.push('Teacher Naam chahiye');
    } else {
      sanitized.name = name;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'subjects')) {
    sanitized.subjects = normalizeSubjects(body.subjects);
  }

  if (Object.prototype.hasOwnProperty.call(body, 'qualification')) {
    sanitized.qualification = cleanString(body.qualification);
  }

  if (Object.prototype.hasOwnProperty.call(body, 'joiningDate')) {
    const raw = body.joiningDate;
    if (raw === null || cleanString(String(raw)) === '') {
      sanitized.joiningDate = null;
    } else {
      const parsed = new Date(raw);
      if (Number.isNaN(parsed.getTime())) {
        errors.push('Joining Date sahi nahi hai');
      } else {
        sanitized.joiningDate = parsed;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'salary')) {
    const raw = body.salary;
    if (raw === null || String(raw).trim() === '') {
      sanitized.salary = null;
    } else {
      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0) {
        errors.push('Salary valid number honi chahiye');
      } else {
        sanitized.salary = num;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'status')) {
    const status = normalizeStatus(body.status);
    if (!status || !TEACHER_STATUSES.includes(status)) {
      errors.push('Status Active ya Inactive hona chahiye');
    } else {
      sanitized.status = status;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

module.exports = {
  validateTeacherQuery,
  validateTeacherCreate,
  validateTeacherUpdate,
  normalizeSubjects,
};

const { EXAM_STATUSES } = require('./exam-model');

function cleanString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function validateExamInput(body = {}) {
  const errors = [];

  const name = cleanString(body.name || body.examName);
  const className = cleanString(body.className || body.class_name || body.class);
  const academicYear = cleanString(body.academicYear || body.academic_year || body.year) || '2026-27';
  const rawDate = body.examDate || body.exam_date;
  const rawSubjects = Array.isArray(body.subjects) ? body.subjects : [];
  const rawStatus = cleanString(body.status) || 'Draft';

  if (!name) {
    errors.push('Exam Naam chahiye');
  }

  if (!className) {
    errors.push('Class chahiye');
  }

  if (!academicYear) {
    errors.push('Academic Year chahiye');
  }

  let examDate = null;
  if (rawDate !== undefined && rawDate !== null && String(rawDate).trim() !== '') {
    const parsed = new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('Exam Date sahi nahi hai');
    } else {
      examDate = parsed;
    }
  }

  if (!EXAM_STATUSES.includes(rawStatus)) {
    errors.push('Status Draft ya Published hona chahiye');
  }

  if (rawSubjects.length === 0) {
    errors.push('Kam se kam ek Subject chahiye');
  }

  const sanitizedSubjects = [];
  rawSubjects.forEach((item, index) => {
    const subject = cleanString(item && (item.subject || item.name));
    const rawMarks = item ? item.totalMarks : undefined;
    const totalMarks = Number(rawMarks);

    if (!subject) {
      errors.push(`Subject #${index + 1} ka naam chahiye`);
    }

    if (
      rawMarks === undefined ||
      rawMarks === null ||
      rawMarks === '' ||
      !Number.isFinite(totalMarks) ||
      totalMarks <= 0
    ) {
      errors.push('Total Marks 0 se zyada hona chahiye');
    }

    sanitizedSubjects.push({
      subject,
      totalMarks: Number.isFinite(totalMarks) ? Math.round(totalMarks * 100) / 100 : 0,
    });
  });

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      name,
      className,
      academicYear,
      examDate,
      subjects: sanitizedSubjects,
      status: rawStatus,
    },
  };
}

module.exports = {
  validateExamInput,
};

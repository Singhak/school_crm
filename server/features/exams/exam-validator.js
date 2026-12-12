const mongoose = require('mongoose');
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
    errors.push('Exam name is required.');
  }

  if (!className) {
    errors.push('Class is required.');
  }

  if (!academicYear) {
    errors.push('Academic year is required.');
  }

  let examDate = null;
  if (rawDate !== undefined && rawDate !== null && String(rawDate).trim() !== '') {
    const parsed = new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('Invalid exam date.');
    } else {
      examDate = parsed;
    }
  }

  if (!EXAM_STATUSES.includes(rawStatus)) {
    errors.push('Status must be Draft or Published.');
  }

  if (rawSubjects.length === 0) {
    errors.push('At least one subject is required.');
  }

  const sanitizedSubjects = [];
  rawSubjects.forEach((item, index) => {
    const subject = cleanString(item && (item.subject || item.name));
    const rawMarks = item ? item.totalMarks : undefined;
    const totalMarks = Number(rawMarks);

    if (!subject) {
      errors.push(`Subject #${index + 1} name is required.`);
    }

    if (
      rawMarks === undefined ||
      rawMarks === null ||
      rawMarks === '' ||
      !Number.isFinite(totalMarks) ||
      totalMarks <= 0
    ) {
      errors.push('Total marks must be greater than 0.');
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

function validateMarksInput(body, exam, options = {}) {
  let rawEntries = [];
  if (Array.isArray(body)) {
    rawEntries = body;
  } else if (body && Array.isArray(body.entries)) {
    rawEntries = body.entries;
  } else if (body && Array.isArray(body.marks)) {
    rawEntries = body.marks;
  } else if (body && typeof body === 'object' && (body.studentId || body.subject)) {
    rawEntries = [body];
  }

  const rawMode =
    options.duplicateMode || (body && !Array.isArray(body) ? body.duplicateMode : '') || 'block';
  const duplicateMode = ['skip', 'overwrite'].includes(String(rawMode).toLowerCase())
    ? String(rawMode).toLowerCase()
    : 'block';

  if (rawEntries.length === 0) {
    return {
      valid: false,
      code: 'VALIDATION_ERROR',
      errors: ['At least one marks entry is required.'],
      sanitized: [],
      skippedInPayload: 0,
    };
  }

  const subjectMap = new Map();
  (exam.subjects || []).forEach((item) => {
    if (item && item.subject) {
      subjectMap.set(String(item.subject).trim().toLowerCase(), {
        subject: String(item.subject).trim(),
        totalMarks: Number(item.totalMarks),
      });
    }
  });

  const errors = [];
  const sanitizedMap = new Map();
  let skippedInPayload = 0;
  let errorCode = 'VALIDATION_ERROR';

  for (let i = 0; i < rawEntries.length; i += 1) {
    const entry = rawEntries[i] || {};
    const studentId = cleanString(String(entry.studentId || ''));
    const rawSubject = cleanString(entry.subject);
    const isAbsent = Boolean(entry.isAbsent);

    if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) {
      errors.push('Invalid student ID.');
      continue;
    }

    const matchedSubject = subjectMap.get(rawSubject.toLowerCase());
    if (!matchedSubject) {
      errors.push('Subject is not part of this exam.');
      continue;
    }

    const dedupKey = `${studentId}::${matchedSubject.subject.toLowerCase()}`;
    if (sanitizedMap.has(dedupKey)) {
      if (duplicateMode === 'block') {
        errorCode = 'DUPLICATE_MARKS';
        errors.push('Marks have already been entered.');
        continue;
      }
      if (duplicateMode === 'skip') {
        skippedInPayload += 1;
        continue;
      }
      // For 'overwrite', validate the new value and replace the earlier entry.
    }

    let marksObtained;
    if (isAbsent) {
      marksObtained = -1;
    } else {
      const rawVal = entry.marksObtained;
      const numericVal = Number(rawVal);
      if (
        rawVal === undefined ||
        rawVal === null ||
        String(rawVal).trim() === '' ||
        !Number.isFinite(numericVal) ||
        numericVal < 0 ||
        numericVal > matchedSubject.totalMarks
      ) {
        errors.push('Marks must be between 0 and total marks.');
        continue;
      }
      marksObtained = Math.round(numericVal * 100) / 100;
    }

    sanitizedMap.set(dedupKey, {
      examId: exam._id,
      studentId,
      subject: matchedSubject.subject,
      marksObtained,
      totalMarks: matchedSubject.totalMarks,
      isAbsent,
    });
  }

  return {
    valid: errors.length === 0,
    code: errorCode,
    errors,
    sanitized: Array.from(sanitizedMap.values()),
    skippedInPayload,
  };
}

function validateMarksCorrectionInput(body = {}) {
  const examId = cleanString(String(body.examId || ''));
  const studentId = cleanString(String(body.studentId || ''));
  const subject = cleanString(body.subject);
  const reason = cleanString(body.reason);
  const rawMarks = body.newMarks !== undefined ? body.newMarks : body.marksObtained;

  if (!examId || !mongoose.Types.ObjectId.isValid(examId)) {
    return { valid: false, code: 'VALIDATION_ERROR', message: 'Invalid exam ID.' };
  }
  if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) {
    return { valid: false, code: 'VALIDATION_ERROR', message: 'Invalid student ID.' };
  }
  if (!subject) {
    return { valid: false, code: 'VALIDATION_ERROR', message: 'Subject is required.' };
  }
  if (!reason) {
    return { valid: false, code: 'REASON_REQUIRED', message: 'Reason required for correction' };
  }

  const numericMarks = Number(rawMarks);
  if (
    rawMarks === undefined ||
    rawMarks === null ||
    String(rawMarks).trim() === '' ||
    !Number.isFinite(numericMarks) ||
    numericMarks < 0
  ) {
    return {
      valid: false,
      code: 'VALIDATION_ERROR',
      message: 'Marks must be between 0 and total marks.',
    };
  }

  return {
    valid: true,
    sanitized: {
      examId,
      studentId,
      subject,
      newMarks: Math.round(numericMarks * 100) / 100,
      reason,
    },
  };
}

module.exports = {
  validateExamInput,
  validateMarksInput,
  validateMarksCorrectionInput,
};

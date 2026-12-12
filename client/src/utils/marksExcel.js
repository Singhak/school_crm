import * as XLSX from 'xlsx';

function normalizeKey(val) {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeHeader(header) {
  return String(header ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s*\((max|total)[^)]*\)\s*$/i, '')
    .replace(/\s+/g, ' ');
}

function isTruthyAbsent(val) {
  const s = normalizeKey(val);
  return s === 'y' || s === 'yes' || s === 'true' || s === '1' || s === 'absent' || s === 'a';
}

function sanitizeFileName(name) {
  return String(name || 'marks_template')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Generates and downloads an Excel (.xlsx) template pre-filled with the class's
 * students and any already-saved marks for the selected exam.
 */
export function downloadMarksTemplate({
  exam,
  students = [],
  savedByStudent = {},
  allowedSubjects = null,
}) {
  if (!exam) return;
  const allSubjects = exam.subjects || [];
  const subjects =
    allowedSubjects && allowedSubjects.length > 0
      ? allSubjects.filter((s) =>
          allowedSubjects.some(
            (a) => normalizeHeader(a) === normalizeHeader(s.subject)
          )
        )
      : allSubjects;

  const rows = students.map((st) => {
    const sid = String(st._id || st.id);
    const saved = savedByStudent[sid] || {};
    const isSavedAbsent = Object.values(saved).some((m) => m.isAbsent);

    const row = {
      'Admission No': st.admission_no || '',
      'Roll No': st.roll_no || '',
      'Student Name': st.student_name || '',
      'Absent (Y/N)': isSavedAbsent ? 'Y' : '',
    };

    subjects.forEach((sub) => {
      const savedSub = saved[sub.subject];
      if (savedSub) {
        row[sub.subject] = savedSub.isAbsent ? 'AB' : savedSub.marksObtained;
      } else {
        row[sub.subject] = '';
      }
    });

    return row;
  });

  if (rows.length === 0) {
    const emptyRow = {
      'Admission No': '',
      'Roll No': '',
      'Student Name': '',
      'Absent (Y/N)': '',
    };
    subjects.forEach((sub) => {
      emptyRow[sub.subject] = '';
    });
    rows.push(emptyRow);
  }

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 10 },
    { wch: 24 },
    { wch: 13 },
    ...subjects.map((sub) => ({ wch: Math.max(12, String(sub.subject).length + 4) })),
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Marks');

  const fileName = `${sanitizeFileName(exam.name)}_${sanitizeFileName(exam.className)}_marks.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

/**
 * Parses an uploaded Excel (.xlsx/.xls) or CSV file into validated marks entries.
 */
export async function parseMarksExcelFile({
  file,
  exam,
  students = [],
  savedByStudent = {},
  duplicateMode = 'skip',
  allowedSubjects = null,
}) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded file has no sheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    throw new Error('No rows found in the uploaded file.');
  }

  // Build student lookup maps
  const byAdmission = new Map();
  const byRoll = new Map();
  const byName = new Map();

  students.forEach((st) => {
    if (st.admission_no) {
      byAdmission.set(normalizeKey(st.admission_no), st);
    }
    if (st.roll_no) {
      const rk = normalizeKey(st.roll_no);
      if (!byRoll.has(rk)) byRoll.set(rk, st);
    }
    if (st.student_name) {
      const nk = normalizeKey(st.student_name);
      if (!byName.has(nk)) byName.set(nk, st);
    }
  });

  const subjects = exam.subjects || [];
  const allowedSubjectSet =
    Array.isArray(allowedSubjects) && allowedSubjects.length > 0
      ? new Set(allowedSubjects.map((s) => normalizeHeader(s)))
      : null;
  const errors = [];
  const studentRowsMap = new Map();
  let duplicateRowsInFile = 0;

  rawRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2; // 1-based + header row
    const normalizedRow = {};
    Object.keys(rawRow).forEach((k) => {
      normalizedRow[normalizeHeader(k)] = rawRow[k];
    });

    const admVal =
      normalizedRow['admission no'] ??
      normalizedRow['admission_no'] ??
      normalizedRow['adm no'] ??
      '';
    const rollVal =
      normalizedRow['roll no'] ??
      normalizedRow['roll_no'] ??
      normalizedRow['roll'] ??
      '';
    const nameVal =
      normalizedRow['student name'] ??
      normalizedRow['student_name'] ??
      normalizedRow['name'] ??
      '';

    // Skip completely blank rows
    const hasAnyValue = Object.values(normalizedRow).some((v) => String(v ?? '').trim() !== '');
    if (!hasAnyValue) return;

    let student = null;
    if (String(admVal).trim()) {
      student = byAdmission.get(normalizeKey(admVal)) || null;
    }
    if (!student && String(rollVal).trim()) {
      student = byRoll.get(normalizeKey(rollVal)) || null;
    }
    if (!student && String(nameVal).trim()) {
      student = byName.get(normalizeKey(nameVal)) || null;
    }

    const studentLabel =
      String(nameVal || admVal || rollVal || `Row ${rowNumber}`).trim();

    if (!student) {
      errors.push({
        rowNumber,
        studentLabel,
        message: `Student "${studentLabel}" not found in ${exam.className}.`,
      });
      return;
    }

    const sid = String(student._id || student.id);
    if (studentRowsMap.has(sid)) {
      duplicateRowsInFile += 1;
      if (duplicateMode === 'skip') {
        return;
      }
    }

    const absentRaw =
      normalizedRow['absent (y/n)'] ??
      normalizedRow['absent'] ??
      normalizedRow['is_absent'] ??
      '';
    const rowAbsent = isTruthyAbsent(absentRaw);

    const rowClassVal =
      normalizedRow['class'] ??
      normalizedRow['class name'] ??
      normalizedRow['class_name'] ??
      '';
    if (
      String(rowClassVal).trim() !== '' &&
      normalizeKey(rowClassVal) !== normalizeKey(exam.className)
    ) {
      errors.push({
        rowNumber,
        studentLabel: student.student_name || studentLabel,
        message: `Row class "${String(rowClassVal).trim()}" does not match exam class "${exam.className}".`,
      });
      return;
    }

    const subjectMarks = {};
    let rowHasError = false;

    subjects.forEach((sub) => {
      const subKey = normalizeHeader(sub.subject);
      const cellVal = normalizedRow[subKey];
      const cellStr = String(cellVal ?? '').trim();

      if (allowedSubjectSet && !allowedSubjectSet.has(subKey)) {
        if (cellStr !== '') {
          rowHasError = true;
          errors.push({
            rowNumber,
            studentLabel: student.student_name || studentLabel,
            message: `You are not assigned to enter marks for "${sub.subject}" in ${exam.className}.`,
          });
        }
        return;
      }

      if (rowAbsent) {
        subjectMarks[sub.subject] = { isAbsent: true, marksObtained: -1 };
        return;
      }

      if (cellStr === '') {
        return;
      }

      if (normalizeKey(cellStr) === 'ab' || normalizeKey(cellStr) === 'absent') {
        subjectMarks[sub.subject] = { isAbsent: true, marksObtained: -1 };
        return;
      }

      const num = Number(cellStr);
      if (!Number.isFinite(num) || num < 0 || num > Number(sub.totalMarks)) {
        rowHasError = true;
        errors.push({
          rowNumber,
          studentLabel: student.student_name || studentLabel,
          message: `${sub.subject}: "${cellStr}" must be between 0 and ${sub.totalMarks}.`,
        });
        return;
      }

      subjectMarks[sub.subject] = {
        isAbsent: false,
        marksObtained: Math.round(num * 100) / 100,
      };
    });

    if (!rowHasError && (rowAbsent || Object.keys(subjectMarks).length > 0)) {
      studentRowsMap.set(sid, {
        student,
        rowAbsent,
        subjectMarks,
      });
    }
  });

  const entries = [];
  const draftUpdates = {};
  const absentUpdates = {};
  let skippedExisting = 0;
  let existingOverwriteCount = 0;

  studentRowsMap.forEach(({ student, rowAbsent, subjectMarks }, sid) => {
    const saved = savedByStudent[sid] || {};
    if (rowAbsent) {
      absentUpdates[sid] = true;
    }

    Object.entries(subjectMarks).forEach(([subject, info]) => {
      const alreadySaved = Boolean(saved[subject]);
      if (alreadySaved) {
        if (duplicateMode === 'skip') {
          skippedExisting += 1;
          return;
        }
        existingOverwriteCount += 1;
      }

      entries.push({
        studentId: sid,
        subject,
        marksObtained: info.marksObtained,
        isAbsent: info.isAbsent,
      });

      if (!info.isAbsent) {
        if (!draftUpdates[sid]) draftUpdates[sid] = {};
        draftUpdates[sid][subject] = String(info.marksObtained);
      }
    });
  });

  return {
    entries,
    draftUpdates,
    absentUpdates,
    errors,
    summary: {
      totalRows: rawRows.length,
      matchedStudents: studentRowsMap.size,
      entriesCount: entries.length,
      skippedDuplicates: duplicateRowsInFile + skippedExisting,
      existingOverwriteCount,
      errorCount: errors.length,
    },
  };
}

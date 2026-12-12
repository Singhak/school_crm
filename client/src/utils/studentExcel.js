import * as XLSX from 'xlsx';

function normalizeHeader(header) {
  return String(header ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export function downloadStudentTemplate() {
  const sampleRows = [
    {
      'Student Name': 'Aarav Verma',
      'Parent Name': 'Rajesh Verma',
      Mobile: '9876543210',
      Class: 'Class 1',
      Section: 'A',
      'Roll No': '1',
      Gender: 'Male',
      Address: 'Sector 12, Main Road',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet['!cols'] = [
    { wch: 22 },
    { wch: 22 },
    { wch: 15 },
    { wch: 12 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 28 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');
  XLSX.writeFile(workbook, 'students_upload_template.xlsx');
}

export async function parseStudentExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    throw new Error('The uploaded file has no sheets.');
  }

  const sheet = workbook.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    throw new Error('No rows found in the uploaded file.');
  }

  const validStudents = [];
  const errors = [];

  rawRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2;
    const norm = {};
    Object.keys(rawRow).forEach((k) => {
      norm[normalizeHeader(k)] = rawRow[k];
    });

    const hasAnyValue = Object.values(norm).some((v) => String(v ?? '').trim() !== '');
    if (!hasAnyValue) return;

    const student_name = String(norm['student name'] ?? norm['name'] ?? '').trim();
    const parent_name = String(norm['parent name'] ?? norm['father name'] ?? '').trim();
    const mobile = String(norm['mobile'] ?? norm['phone'] ?? '').replace(/\D/g, '').trim();
    const class_name = String(norm['class'] ?? norm['class name'] ?? '').trim();
    const section = String(norm['section'] ?? 'A').trim() || 'A';
    const roll_no = String(norm['roll no'] ?? norm['roll'] ?? '').trim();
    const rawGender = String(norm['gender'] ?? '').trim();
    const gender = ['Male', 'Female', 'Other'].find(
      (g) => g.toLowerCase() === rawGender.toLowerCase()
    ) || '';
    const address = String(norm['address'] ?? '').trim();

    const rowIssues = [];
    if (!student_name) rowIssues.push('Student Name is required');
    if (!parent_name) rowIssues.push('Parent Name is required');
    if (!/^\d{10}$/.test(mobile)) rowIssues.push('Mobile must be 10 digits');
    if (!class_name) rowIssues.push('Class is required');
    if (!section) rowIssues.push('Section is required');

    if (rowIssues.length > 0) {
      errors.push({
        rowNumber,
        label: student_name || `Row ${rowNumber}`,
        message: rowIssues.join(', '),
      });
      return;
    }

    validStudents.push({
      student_name,
      parent_name,
      mobile,
      class_name,
      section,
      roll_no,
      gender,
      address,
    });
  });

  return { validStudents, errors, totalRows: rawRows.length };
}

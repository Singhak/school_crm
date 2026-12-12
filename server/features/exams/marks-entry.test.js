const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const app = require('../../index');
const { Exam } = require('./exam-model');
const { Marks } = require('./marks-model');
const { Student } = require('../student/student-model');
const { TeacherAssign } = require('../teachers/teacher-assign-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-502-${Date.now()}`;

let server;
let baseUrl;
let authToken;
let principalToken;
let draftExamId;
let publishedExamId;
const studentAId = new mongoose.Types.ObjectId().toString();
const studentBId = new mongoose.Types.ObjectId().toString();
const createdExamIds = [];

async function apiRequest(method, endpoint, body = null, tokenOverride = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenOverride || principalToken}`,
    },
  };
  if (body !== null) {
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${endpoint}`, options);
  const json = await res.json();
  return { status: res.status, json };
}

test.before(async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  authToken = jwt.sign(
    { id: 'test-teacher-502', role: 'teacher', name: 'Test Teacher 502' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
  principalToken = jwt.sign(
    { id: 'test-principal-502', role: 'principal', name: 'Test Principal 502' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });

  // Create Draft Exam for Class 1
  const draftRes = await apiRequest(
    'POST',
    '/exams',
    {
      name: `Unit Test ${TEST_TAG}`,
      className: 'Class 1',
      academicYear: '2026-27',
      subjects: [
        { subject: 'Maths', totalMarks: 100 },
        { subject: 'Hindi', totalMarks: 100 },
      ],
    },
    principalToken
  );
  assert.equal(draftRes.status, 201);
  draftExamId = draftRes.json.data._id;
  createdExamIds.push(draftExamId);

  // Create Published Exam for Class 1
  const pubRes = await apiRequest(
    'POST',
    '/exams',
    {
      name: `Published Test ${TEST_TAG}`,
      className: 'Class 1',
      academicYear: '2026-27',
      status: 'Published',
      subjects: [{ subject: 'Maths', totalMarks: 100 }],
    },
    principalToken
  );
  assert.equal(pubRes.status, 201);
  publishedExamId = pubRes.json.data._id;
  createdExamIds.push(publishedExamId);
});

test.after(async () => {
  if (createdExamIds.length > 0) {
    await Marks.deleteMany({ examId: { $in: createdExamIds } });
    await Exam.deleteMany({ _id: { $in: createdExamIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1: Marks Entry Saves (2 Entries for Student A, Success message)', async () => {
  const { status, json } = await apiRequest('POST', `/exams/${draftExamId}/marks`, {
    entries: [
      { studentId: studentAId, subject: 'Maths', marksObtained: 80 },
      { studentId: studentAId, subject: 'Hindi', marksObtained: 70 },
    ],
  });

  assert.equal(status, 201);
  assert.equal(json.success, true);
  assert.equal(json.message, 'Marks saved successfully.');
  assert.equal(json.data.length, 2);

  const getRes = await apiRequest('GET', `/exams/${draftExamId}/marks?studentId=${studentAId}`);
  assert.equal(getRes.status, 200);
  assert.equal(getRes.json.success, true);
  assert.equal(getRes.json.data.length, 2);
});

test('Test 2: Out Of Range Blocked (> Total Marks -> Error, no DB entry)', async () => {
  const { status, json } = await apiRequest('POST', `/exams/${draftExamId}/marks`, {
    entries: [{ studentId: studentBId, subject: 'Maths', marksObtained: 150 }],
  });

  assert.equal(status, 400);
  assert.equal(json.success, false);
  assert.equal(json.error.message, 'Marks must be between 0 and total marks.');

  const count = await Marks.countDocuments({ examId: draftExamId, studentId: studentBId });
  assert.equal(count, 0);
});

test('Test 3: Negative Blocked (-10 -> Error, no DB entry)', async () => {
  const { status, json } = await apiRequest('POST', `/exams/${draftExamId}/marks`, {
    entries: [{ studentId: studentBId, subject: 'Maths', marksObtained: -10 }],
  });

  assert.equal(status, 400);
  assert.equal(json.success, false);
  assert.equal(json.error.message, 'Marks must be between 0 and total marks.');

  const count = await Marks.countDocuments({ examId: draftExamId, studentId: studentBId });
  assert.equal(count, 0);
});

test('Test 4: Duplicate Blocked ("Marks have already been entered.")', async () => {
  const { status, json } = await apiRequest('POST', `/exams/${draftExamId}/marks`, {
    entries: [{ studentId: studentAId, subject: 'Maths', marksObtained: 85 }],
  });

  assert.equal(status, 409);
  assert.equal(json.success, false);
  assert.equal(json.error.message, 'Marks have already been entered.');
});

test('Test 5: Published Exam Entry Blocked ("Cannot enter marks for a published exam.")', async () => {
  const { status, json } = await apiRequest('POST', `/exams/${publishedExamId}/marks`, {
    entries: [{ studentId: studentAId, subject: 'Maths', marksObtained: 90 }],
  });

  assert.equal(status, 400);
  assert.equal(json.success, false);
  assert.equal(json.error.message, 'Cannot enter marks for a published exam.');
});

test('Absent Student Marks saved with isAbsent=true and marksObtained=-1', async () => {
  const { status, json } = await apiRequest('POST', `/exams/${draftExamId}/marks`, {
    entries: [
      { studentId: studentBId, subject: 'Maths', marksObtained: -1, isAbsent: true },
      { studentId: studentBId, subject: 'Hindi', marksObtained: -1, isAbsent: true },
    ],
  });

  assert.equal(status, 201);
  assert.equal(json.success, true);
  assert.equal(json.data.length, 2);
  assert.equal(json.data[0].isAbsent, true);
  assert.equal(json.data[0].marksObtained, -1);
});

test('Bulk Upload Skip Duplicate Mode skips existing and payload duplicates', async () => {
  const studentCId = new mongoose.Types.ObjectId().toString();
  const { status, json } = await apiRequest('POST', `/exams/${draftExamId}/marks`, {
    duplicateMode: 'skip',
    entries: [
      { studentId: studentAId, subject: 'Maths', marksObtained: 99 },
      { studentId: studentCId, subject: 'Maths', marksObtained: 75 },
      { studentId: studentCId, subject: 'Maths', marksObtained: 88 },
    ],
  });

  assert.equal(status, 201);
  assert.equal(json.success, true);
  assert.equal(json.meta.insertedCount, 1);
  assert.equal(json.meta.skippedCount, 2);

  const studentAMarks = await Marks.findOne({ examId: draftExamId, studentId: studentAId, subject: 'Maths' }).lean();
  assert.equal(studentAMarks.marksObtained, 80);

  const studentCMarks = await Marks.findOne({ examId: draftExamId, studentId: studentCId, subject: 'Maths' }).lean();
  assert.equal(studentCMarks.marksObtained, 75);
});

test('Bulk Upload Overwrite Duplicate Mode updates existing and uses latest payload row', async () => {
  const { status, json } = await apiRequest('POST', `/exams/${draftExamId}/marks`, {
    duplicateMode: 'overwrite',
    entries: [
      { studentId: studentAId, subject: 'Maths', marksObtained: 91 },
      { studentId: studentAId, subject: 'Maths', marksObtained: 95 },
    ],
  });

  assert.equal(status, 201);
  assert.equal(json.success, true);
  assert.equal(json.meta.updatedCount, 1);

  const studentAMarks = await Marks.findOne({ examId: draftExamId, studentId: studentAId, subject: 'Maths' }).lean();
  assert.equal(studentAMarks.marksObtained, 95);
});

test('Rejects marks for a student belonging to another class', async () => {
  const otherClassStudent = await Student.create({
    enquiryId: new mongoose.Types.ObjectId(),
    admission_no: `ADM-${TEST_TAG}-OTHER`,
    student_name: 'Other Class Student',
    class_name: 'Class 5',
    section: 'A',
    parent_name: 'Parent Five',
    mobile: '9876500111',
  });

  try {
    const { status, json } = await apiRequest('POST', `/exams/${draftExamId}/marks`, {
      duplicateMode: 'overwrite',
      entries: [{ studentId: otherClassStudent._id.toString(), subject: 'Maths', marksObtained: 80 }],
    });

    assert.equal(status, 400);
    assert.equal(json.success, false);
    assert.equal(json.error.code, 'STUDENT_CLASS_MISMATCH');
  } finally {
    await Student.deleteOne({ _id: otherClassStudent._id });
  }
});

test('Teacher cannot upload marks for a student outside assigned class/section', async () => {
  const scopedTeacherId = new mongoose.Types.ObjectId();
  const scopedTeacherToken = jwt.sign(
    { id: scopedTeacherId.toString(), role: 'teacher', name: 'Scoped Teacher' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const assignDoc = await TeacherAssign.create({
    teacherId: scopedTeacherId,
    teacherName: 'Scoped Teacher',
    className: 'Class 1-A',
    subject: 'Maths',
    day: 'Monday',
    period: 1,
  });

  const sectionBStudent = await Student.create({
    enquiryId: new mongoose.Types.ObjectId(),
    admission_no: `ADM-${TEST_TAG}-1B`,
    student_name: 'Section B Student',
    class_name: 'Class 1',
    section: 'B',
    parent_name: 'Parent B',
    mobile: '9876500222',
  });

  try {
    const { status, json } = await apiRequest(
      'POST',
      `/exams/${draftExamId}/marks`,
      {
        duplicateMode: 'overwrite',
        entries: [{ studentId: sectionBStudent._id.toString(), subject: 'Maths', marksObtained: 85 }],
      },
      scopedTeacherToken
    );

    assert.equal(status, 403);
    assert.equal(json.success, false);
    assert.equal(json.error.code, 'FORBIDDEN_CLASS_SCOPE');
  } finally {
    await TeacherAssign.deleteOne({ _id: assignDoc._id });
    await Student.deleteOne({ _id: sectionBStudent._id });
  }
});

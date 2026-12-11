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
const { ResultNotification } = require('./result-notification-model');
const { Student } = require('../student/student-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-504-${Date.now()}`;

let server;
let baseUrl;
let authToken;
let unitExamId;
let bulkExamId;

const createdExamIds = [];
const createdStudentIds = [];

let studentAId;
let studentBId;
const bulkStudentIds = [];

async function apiRequest(method, endpoint, body = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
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
    { id: 'test-principal-504', role: 'principal', name: 'Test Principal 504' },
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

  // Create Student A (75% B+ Pass) & Student B (Fail)
  const studentA = await Student.create({
    admission_no: `ADM-${TEST_TAG}-A`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: 'Aarav Sharma',
    mobile: '9876543210',
    parent_name: 'Rajesh Sharma',
    class_name: 'Class 1',
    section: 'A',
    roll_no: '101',
  });
  studentAId = String(studentA._id);
  createdStudentIds.push(studentA._id);

  const studentB = await Student.create({
    admission_no: `ADM-${TEST_TAG}-B`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: 'Rohan Verma',
    mobile: '9876543211',
    parent_name: 'Suresh Verma',
    class_name: 'Class 1',
    section: 'A',
    roll_no: '102',
  });
  studentBId = String(studentB._id);
  createdStudentIds.push(studentB._id);

  // Create Unit Test Exam
  const examRes = await apiRequest('POST', '/exams', {
    name: `Unit Test ${TEST_TAG}`,
    className: 'Class 1',
    academicYear: '2026-27',
    subjects: [
      { subject: 'Maths', totalMarks: 100 },
      { subject: 'Hindi', totalMarks: 100 },
    ],
  });
  assert.equal(examRes.status, 201);
  unitExamId = examRes.json.data._id;
  createdExamIds.push(unitExamId);

  // Enter marks: Student A -> 80+70 = 150/200 = 75% B+ Pass; Student B -> 30+80 = 110/200 Fail
  const marksRes = await apiRequest('POST', `/exams/${unitExamId}/marks`, {
    entries: [
      { studentId: studentAId, subject: 'Maths', marksObtained: 80 },
      { studentId: studentAId, subject: 'Hindi', marksObtained: 70 },
      { studentId: studentBId, subject: 'Maths', marksObtained: 30 },
      { studentId: studentBId, subject: 'Hindi', marksObtained: 80 },
    ],
  });
  assert.equal(marksRes.status, 201);

  // Create Bulk Exam with 55 students to test Max 50 rule
  const bulkExamRes = await apiRequest('POST', '/exams', {
    name: `Bulk Test ${TEST_TAG}`,
    className: 'Class 2',
    academicYear: '2026-27',
    subjects: [{ subject: 'Maths', totalMarks: 100 }],
  });
  assert.equal(bulkExamRes.status, 201);
  bulkExamId = bulkExamRes.json.data._id;
  createdExamIds.push(bulkExamId);

  const bulkStudentDocs = [];
  for (let i = 0; i < 55; i += 1) {
    bulkStudentDocs.push({
      admission_no: `ADM-${TEST_TAG}-BULK-${i}`,
      enquiryId: new mongoose.Types.ObjectId(),
      student_name: `Bulk Student ${i + 1}`,
      mobile: `9876500${String(i).padStart(3, '0')}`,
      parent_name: `Parent ${i + 1}`,
      class_name: 'Class 2',
      section: 'A',
      roll_no: String(i + 1),
    });
  }
  const insertedStudents = await Student.insertMany(bulkStudentDocs);
  for (const s of insertedStudents) {
    createdStudentIds.push(s._id);
    bulkStudentIds.push(String(s._id));
  }

  const bulkMarksDocs = bulkStudentIds.map((sid) => ({
    examId: bulkExamId,
    studentId: sid,
    subject: 'Maths',
    marksObtained: 75,
    totalMarks: 100,
    isAbsent: false,
  }));
  await Marks.insertMany(bulkMarksDocs);
  await apiRequest('POST', `/exams/${bulkExamId}/publish`);
});

test.after(async () => {
  await ResultNotification.deleteMany({ examId: { $in: createdExamIds } });
  await Marks.deleteMany({ examId: { $in: createdExamIds } });
  await Exam.deleteMany({ _id: { $in: createdExamIds } });
  await Student.deleteMany({ _id: { $in: createdStudentIds } });
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1 - Publish Works: Draft -> Published and marks entry blocked after publish', async () => {
  const res = await apiRequest('POST', `/exams/${unitExamId}/publish`);
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);
  assert.equal(res.json.data.status, 'Published');

  // Verify marks entry is blocked after publish
  const marksBlocked = await apiRequest('POST', `/exams/${unitExamId}/marks`, {
    entries: [{ studentId: studentAId, subject: 'Maths', marksObtained: 90 }],
  });
  assert.equal(marksBlocked.status, 400);
});

test('Test 2 - Duplicate Publish Blocked with exact message', async () => {
  const res = await apiRequest('POST', `/exams/${unitExamId}/publish`);
  assert.equal(res.status, 409);
  assert.equal(res.json.success, false);
  assert.equal(res.json.error.message, 'Result is already published.');
});

test('Test 3 - Single Notify Creates DB Entry with Total / % / Grade', async () => {
  const res = await apiRequest('POST', `/exams/${unitExamId}/notify/${studentAId}`);
  assert.equal(res.status, 201);
  assert.equal(res.json.success, true);
  assert.equal(res.json.data.channel, 'WhatsApp');
  assert.equal(res.json.data.status, 'Sent');
  assert.match(res.json.data.message, /Hello Rajesh Sharma/);
  assert.match(res.json.data.message, /Aarav Sharma/);
  assert.match(res.json.data.message, /Total: 150\/200/);
  assert.match(res.json.data.message, /Percentage: 75%/);
  assert.match(res.json.data.message, /Grade: B\+/);
  assert.match(res.json.data.message, /Result: Pass/);

  const dbCount = await ResultNotification.countDocuments({
    examId: unitExamId,
    studentId: studentAId,
  });
  assert.equal(dbCount, 1);
});

test('Test 4 - Duplicate Notify Blocked with exact message and no second DB entry', async () => {
  const res = await apiRequest('POST', `/exams/${unitExamId}/notify/${studentAId}`);
  assert.equal(res.status, 409);
  assert.equal(res.json.success, false);
  assert.equal(res.json.error.message, 'Notification for this exam has already been sent.');

  const dbCount = await ResultNotification.countDocuments({
    examId: unitExamId,
    studentId: studentAId,
  });
  assert.equal(dbCount, 1);
});

test('Test 5 - Bulk Notify sends max 50 and 1 per student', async () => {
  // Explicit > 50 array should be rejected
  const overLimitRes = await apiRequest('POST', `/exams/${bulkExamId}/notify/bulk`, {
    studentIds: bulkStudentIds,
  });
  assert.equal(overLimitRes.status, 400);

  // Without explicit list, server caps pending batch at 50
  const bulkRes = await apiRequest('POST', `/exams/${bulkExamId}/notify/bulk`, {});
  assert.equal(bulkRes.status, 201);
  assert.equal(bulkRes.json.data.sentCount, 50);

  const totalSaved = await ResultNotification.countDocuments({ examId: bulkExamId });
  assert.equal(totalSaved, 50);

  // History endpoint returns saved entries
  const historyRes = await apiRequest('GET', `/exams/${unitExamId}/notify/history`);
  assert.equal(historyRes.status, 200);
  assert.equal(historyRes.json.data.length, 1);
});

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

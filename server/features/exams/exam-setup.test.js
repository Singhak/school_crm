const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const app = require('../../index');
const { Exam } = require('./exam-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-501-${Date.now()}`;

let server;
let baseUrl;
let authToken;
const createdExamIds = [];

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
    { id: 'test-admin-501', role: 'admin', name: 'Test Admin 501' },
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
});

test.after(async () => {
  if (createdExamIds.length > 0) {
    await Exam.deleteMany({ _id: { $in: createdExamIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1: Create Exam Saves with Draft status', async () => {
  const { status, json } = await apiRequest('POST', '/exams', {
    name: `Unit Test ${TEST_TAG}`,
    className: 'Class 1',
    academicYear: '2026-27',
    examDate: '2026-09-15',
    subjects: [
      { subject: 'Maths', totalMarks: 100 },
      { subject: 'Hindi', totalMarks: 100 },
    ],
  });

  assert.equal(status, 201);
  assert.equal(json.success, true);
  assert.equal(json.data.name, `Unit Test ${TEST_TAG}`);
  assert.equal(json.data.className, 'Class 1');
  assert.equal(json.data.academicYear, '2026-27');
  assert.equal(json.data.status, 'Draft');
  assert.equal(json.data.subjects.length, 2);

  createdExamIds.push(json.data._id);

  const listRes = await apiRequest('GET', '/exams?class=Class%201&year=2026-27');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.json.success, true);
  assert.ok(listRes.json.data.some((e) => e._id === json.data._id));
});

test('Test 2: Duplicate Exam Blocked with "This exam already exists."', async () => {
  const { status, json } = await apiRequest('POST', '/exams', {
    name: `Unit Test ${TEST_TAG}`,
    className: 'Class 1',
    academicYear: '2026-27',
    subjects: [{ subject: 'Maths', totalMarks: 100 }],
  });

  assert.equal(status, 409);
  assert.equal(json.success, false);
  assert.equal(json.error.message, 'This exam already exists.');

  const count = await Exam.countDocuments({
    name: `Unit Test ${TEST_TAG}`,
    className: 'Class 1',
    academicYear: '2026-27',
  });
  assert.equal(count, 1);
});

test('Test 3: Total Marks 0 or negative blocked with "Total marks must be greater than 0."', async () => {
  const zeroRes = await apiRequest('POST', '/exams', {
    name: `Zero Marks ${TEST_TAG}`,
    className: 'Class 2',
    academicYear: '2026-27',
    subjects: [{ subject: 'Maths', totalMarks: 0 }],
  });

  assert.equal(zeroRes.status, 400);
  assert.equal(zeroRes.json.success, false);
  assert.equal(zeroRes.json.error.message, 'Total marks must be greater than 0.');

  const negRes = await apiRequest('POST', '/exams', {
    name: `Neg Marks ${TEST_TAG}`,
    className: 'Class 2',
    academicYear: '2026-27',
    subjects: [{ subject: 'Maths', totalMarks: -10 }],
  });

  assert.equal(negRes.status, 400);
  assert.equal(negRes.json.success, false);
  assert.equal(negRes.json.error.message, 'Total marks must be greater than 0.');
});

test('Test 4: Edit Draft Allowed, Published Exam Edit Blocked', async () => {
  const examId = createdExamIds[0];

  // Draft edit + publish
  const editDraftRes = await apiRequest('PUT', `/exams/${examId}`, {
    name: `Unit Test ${TEST_TAG}`,
    className: 'Class 1',
    academicYear: '2026-27',
    subjects: [
      { subject: 'Maths', totalMarks: 100 },
      { subject: 'Hindi', totalMarks: 100 },
      { subject: 'English', totalMarks: 50 },
    ],
    status: 'Published',
  });

  assert.equal(editDraftRes.status, 200);
  assert.equal(editDraftRes.json.success, true);
  assert.equal(editDraftRes.json.data.status, 'Published');
  assert.equal(editDraftRes.json.data.subjects.length, 3);

  // Try editing Published exam
  const editPublishedRes = await apiRequest('PUT', `/exams/${examId}`, {
    name: `Unit Test ${TEST_TAG}`,
    className: 'Class 1',
    academicYear: '2026-27',
    subjects: [{ subject: 'Maths', totalMarks: 80 }],
    status: 'Draft',
  });

  assert.equal(editPublishedRes.status, 400);
  assert.equal(editPublishedRes.json.success, false);
  assert.equal(editPublishedRes.json.error.message, 'Cannot edit a published exam.');
});

test('Test 5: Filter by class and search by name works', async () => {
  // Create another exam in Class 2 so filter is meaningful
  const otherRes = await apiRequest('POST', '/exams', {
    name: `Half Yearly ${TEST_TAG}`,
    className: 'Class 2',
    academicYear: '2026-27',
    subjects: [{ subject: 'Science', totalMarks: 100 }],
  });
  assert.equal(otherRes.status, 201);
  createdExamIds.push(otherRes.data ? otherRes.data._id : otherRes.json.data._id);

  const filterRes = await apiRequest(
    'GET',
    `/exams?class=Class%201&search=${encodeURIComponent(`Unit`)}`
  );
  assert.equal(filterRes.status, 200);
  assert.equal(filterRes.json.success, true);
  const matching = filterRes.json.data.filter((e) => e.name.includes(TEST_TAG));
  assert.equal(matching.length, 1);
  assert.equal(matching[0].className, 'Class 1');
  assert.ok(matching[0].name.includes('Unit Test'));
});

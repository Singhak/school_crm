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
const TEST_TAG = `TEST-503-${Date.now()}`;

let server;
let baseUrl;
let authToken;
let unitExamId;
let emptyExamId;
const studentAId = new mongoose.Types.ObjectId().toString(); // 80+70 = 150/200 = 75% B+ Pass
const studentBId = new mongoose.Types.ObjectId().toString(); // 30+80 = 110/200 = 55% Fail (Maths < 40)
const studentCId = new mongoose.Types.ObjectId().toString(); // 90+90 = 180/200 = 90% A+ Pass
const studentDId = new mongoose.Types.ObjectId().toString(); // 75+75 = 150/200 = 75% B+ Pass (tie with A)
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
    { id: 'test-principal-503', role: 'principal', name: 'Test Principal 503' },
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

  // Enter marks for A, B, C, D
  const marksRes = await apiRequest('POST', `/exams/${unitExamId}/marks`, {
    entries: [
      { studentId: studentAId, subject: 'Maths', marksObtained: 80 },
      { studentId: studentAId, subject: 'Hindi', marksObtained: 70 },
      { studentId: studentBId, subject: 'Maths', marksObtained: 30 },
      { studentId: studentBId, subject: 'Hindi', marksObtained: 80 },
      { studentId: studentCId, subject: 'Maths', marksObtained: 90 },
      { studentId: studentCId, subject: 'Hindi', marksObtained: 90 },
      { studentId: studentDId, subject: 'Maths', marksObtained: 75 },
      { studentId: studentDId, subject: 'Hindi', marksObtained: 75 },
    ],
  });
  assert.equal(marksRes.status, 201);

  // Create Empty Exam (no marks)
  const emptyRes = await apiRequest('POST', '/exams', {
    name: `Empty Test ${TEST_TAG}`,
    className: 'Class 1',
    academicYear: '2026-27',
    subjects: [{ subject: 'Maths', totalMarks: 100 }],
  });
  assert.equal(emptyRes.status, 201);
  emptyExamId = emptyRes.json.data._id;
  createdExamIds.push(emptyExamId);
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

test('Test 1: Total / % / Grade Correct for Student A (150/200 = 75%, Grade B+, Pass)', async () => {
  const { status, json } = await apiRequest('GET', `/exams/${unitExamId}/result?studentId=${studentAId}`);
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.totalObtained, 150);
  assert.equal(json.data.totalMarks, 200);
  assert.equal(json.data.percentage, 75);
  assert.equal(json.data.grade, 'B+');
  assert.equal(json.data.result, 'Pass');
});

test('Test 2: Fail Rule Correct - Student B (Maths 30 < 40 -> Fail despite 55% overall)', async () => {
  const { status, json } = await apiRequest('GET', `/exams/${unitExamId}/result?studentId=${studentBId}`);
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.totalObtained, 110);
  assert.equal(json.data.percentage, 55);
  assert.equal(json.data.result, 'Fail');
  assert.equal(json.data.grade, 'Fail');
});

test('Test 3: Rank Correct & Same % gets Same Rank (C=1, A=2, D=2, B=4)', async () => {
  const { status, json } = await apiRequest('GET', `/exams/${unitExamId}/result/class-wise`);
  assert.equal(status, 200);
  assert.equal(json.success, true);

  const byId = new Map(json.data.results.map((r) => [r.studentId, r]));
  assert.equal(byId.get(studentCId).rank, 1);
  assert.equal(byId.get(studentCId).grade, 'A+');
  assert.equal(byId.get(studentAId).rank, 2);
  assert.equal(byId.get(studentDId).rank, 2);
  assert.equal(byId.get(studentBId).rank, 4);

  assert.equal(json.data.stats.totalStudents, 4);
  assert.equal(json.data.stats.passCount, 3);
  assert.equal(json.data.stats.failCount, 1);
});

test('Test 4: Report Card Endpoint Returns Exam, Student, Subjects, and Summary', async () => {
  const { status, json } = await apiRequest('GET', `/exams/${unitExamId}/report-card/${studentAId}`);
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.exam.name, `Unit Test ${TEST_TAG}`);
  assert.equal(json.data.subjects.length, 2);
  assert.equal(json.data.subjects[0].subject, 'Maths');
  assert.equal(json.data.subjects[0].grade, 'A');
  assert.equal(json.data.subjects[1].subject, 'Hindi');
  assert.equal(json.data.subjects[1].grade, 'B+');
  assert.equal(json.data.summary.totalObtained, 150);
  assert.equal(json.data.summary.totalMarks, 200);
  assert.equal(json.data.summary.percentage, 75);
  assert.equal(json.data.summary.grade, 'B+');
  assert.equal(json.data.summary.result, 'Pass');
  assert.equal(json.data.summary.rank, 2);
});

test('Test 6: Empty Exam Returns Empty Results List & Zero Stats', async () => {
  const { status, json } = await apiRequest('GET', `/exams/${emptyExamId}/result/class-wise`);
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.results.length, 0);
  assert.equal(json.data.stats.totalStudents, 0);
  assert.equal(json.data.stats.passCount, 0);
  assert.equal(json.data.stats.failCount, 0);
  assert.equal(json.data.stats.avgPercentage, 0);
});

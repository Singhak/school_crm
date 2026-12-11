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

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-505-${Date.now()}`;

let server;
let baseUrl;
let authToken;
let unitExamId;
const createdExamIds = [];
const createdStudentIds = [];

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
  const uri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  authToken = jwt.sign(
    { id: 'test-principal-505', role: 'principal', name: 'Test Principal 505' },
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

  const examRes = await apiRequest('POST', '/exams', {
    name: `Unit Test ${TEST_TAG}`,
    className: 'Class 10',
    academicYear: '2026-27',
    subjects: [
      { subject: 'Maths', totalMarks: 100 },
      { subject: 'Science', totalMarks: 100 },
    ],
  });
  assert.equal(examRes.status, 201);
  unitExamId = examRes.json.data._id;
  createdExamIds.push(unitExamId);

  const studentDefs = [
    { name: 'Student A', adm: `ADM505-A-${Date.now()}`, maths: 80, science: 70 }, // 75%
    { name: 'Student B', adm: `ADM505-B-${Date.now()}`, maths: 30, science: 80 }, // 55% Fail
    { name: 'Student C', adm: `ADM505-C-${Date.now()}`, maths: 95, science: 95 }, // 95%
    { name: 'Student D', adm: `ADM505-D-${Date.now()}`, maths: 85, science: 85 }, // 85%
    { name: 'Student E', adm: `ADM505-E-${Date.now()}`, maths: 65, science: 65 }, // 65%
    { name: 'Student F', adm: `ADM505-F-${Date.now()}`, maths: 50, science: 50 }, // 50%
  ];

  const entries = [];
  for (let i = 0; i < studentDefs.length; i += 1) {
    const def = studentDefs[i];
    const studentDoc = await Student.create({
      admission_no: def.adm,
      student_name: def.name,
      parent_name: `Parent ${i + 1}`,
      mobile: `987654000${i}`,
      class_name: 'Class 10',
      section: 'A',
      enquiryId: new mongoose.Types.ObjectId(),
      roll_no: String(i + 1),
      admission_date: new Date(),
    });
    createdStudentIds.push(studentDoc._id);
    entries.push(
      { studentId: studentDoc._id.toString(), subject: 'Maths', marksObtained: def.maths },
      { studentId: studentDoc._id.toString(), subject: 'Science', marksObtained: def.science }
    );
  }

  const marksRes = await apiRequest('POST', `/exams/${unitExamId}/marks`, { entries });
  assert.equal(marksRes.status, 201);
});

test.after(async () => {
  if (createdExamIds.length > 0) {
    await Marks.deleteMany({ examId: { $in: createdExamIds } });
    await Exam.deleteMany({ _id: { $in: createdExamIds } });
  }
  if (createdStudentIds.length > 0) {
    await Student.deleteMany({ _id: { $in: createdStudentIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1: Analysis endpoint returns Class Avg %, Subject Avg, Top 5, Fail Count', async () => {
  const res = await apiRequest('GET', `/exams/${unitExamId}/analysis`);
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);

  const { summary, subjectAnalysis, topStudents } = res.json.data;
  assert.equal(summary.totalStudents, 6);
  // (75 + 55 + 95 + 85 + 65 + 50) / 6 = 425 / 6 = 70.83%
  assert.equal(summary.classAvgPercentage, 70.83);
  assert.equal(summary.failCount, 1); // Student B failed Maths (30 < 40)
  assert.equal(summary.passCount, 5);

  const maths = subjectAnalysis.find((s) => s.subject === 'Maths');
  assert.ok(maths);
  // (80+30+95+85+65+50)/6 = 405/6 = 67.5
  assert.equal(maths.avgMarks, 67.5);
  assert.equal(maths.failCount, 1);

  assert.equal(topStudents.length, 5);
});

test('Test 6: Top 5 Students ordered by percentage descending', async () => {
  const res = await apiRequest('GET', `/exams/${unitExamId}/analysis`);
  assert.equal(res.status, 200);
  const { topStudents } = res.json.data;
  assert.equal(topStudents.length, 5);
  assert.deepEqual(
    topStudents.map((s) => s.studentName),
    ['Student C', 'Student D', 'Student A', 'Student E', 'Student B']
  );
  for (let i = 1; i < topStudents.length; i += 1) {
    assert.ok(topStudents[i - 1].percentage >= topStudents[i].percentage);
  }
});

test('Test 4: Correction without Reason blocked with "Reason required for correction"', async () => {
  const studentAId = createdStudentIds[0].toString();
  const beforeCount = await Marks.countDocuments({ examId: unitExamId, studentId: studentAId });

  const res = await apiRequest('POST', '/exams/marks/correction', {
    examId: unitExamId,
    studentId: studentAId,
    subject: 'Maths',
    newMarks: 90,
    reason: '   ',
  });

  assert.equal(res.status, 400);
  assert.equal(res.json.success, false);
  assert.equal(res.json.error.message, 'Reason required for correction');

  const afterCount = await Marks.countDocuments({ examId: unitExamId, studentId: studentAId });
  assert.equal(afterCount, beforeCount);
});

test('Test 5: Correction out of range (> totalMarks) blocked', async () => {
  const studentAId = createdStudentIds[0].toString();
  const beforeCount = await Marks.countDocuments({ examId: unitExamId, studentId: studentAId });

  const res = await apiRequest('POST', '/exams/marks/correction', {
    examId: unitExamId,
    studentId: studentAId,
    subject: 'Maths',
    newMarks: 150,
    reason: 'Wrong entry',
  });

  assert.equal(res.status, 400);
  assert.equal(res.json.success, false);
  assert.equal(res.json.error.message, 'Marks 0 se Total Marks ke beech me hone chahiye');

  const afterCount = await Marks.countDocuments({ examId: unitExamId, studentId: studentAId });
  assert.equal(afterCount, beforeCount);
});

test('Test 2: Correction creates new entry, preserves Original, updates Ledger & Result %', async () => {
  const studentAId = createdStudentIds[0].toString();

  const corrRes = await apiRequest('POST', '/exams/marks/correction', {
    examId: unitExamId,
    studentId: studentAId,
    subject: 'Maths',
    newMarks: 90,
    reason: 'Galat entry',
  });

  assert.equal(corrRes.status, 201);
  assert.equal(corrRes.json.success, true);
  assert.equal(corrRes.json.data.correction.type, 'correction');
  assert.equal(corrRes.json.data.correction.marksObtained, 90);
  assert.equal(corrRes.json.data.correction.reason, 'Galat entry');
  assert.ok(corrRes.json.data.correction.linkedMarksId);

  // Student A: Maths 90 + Science 70 = 160/200 = 80% Grade A
  assert.equal(corrRes.json.data.updatedResult.totalObtained, 160);
  assert.equal(corrRes.json.data.updatedResult.percentage, 80);
  assert.equal(corrRes.json.data.updatedResult.grade, 'A');

  // Check Ledger has BOTH Original (80) and Correction (90)
  const ledgerRes = await apiRequest(
    'GET',
    `/exams/marks/ledger?studentId=${studentAId}&examId=${unitExamId}`
  );
  assert.equal(ledgerRes.status, 200);
  const mathsEntries = ledgerRes.json.data.entries.filter((e) => e.subject === 'Maths');
  assert.equal(mathsEntries.length, 2);
  assert.equal(mathsEntries[0].type, 'original');
  assert.equal(mathsEntries[0].newMarks, 80);
  assert.equal(mathsEntries[1].type, 'correction');
  assert.equal(mathsEntries[1].originalMarks, 80);
  assert.equal(mathsEntries[1].newMarks, 90);
  assert.equal(mathsEntries[1].reason, 'Galat entry');

  // Check Result endpoint also reflects updated 80%
  const resultRes = await apiRequest('GET', `/exams/${unitExamId}/result?studentId=${studentAId}`);
  assert.equal(resultRes.status, 200);
  assert.equal(resultRes.json.data.percentage, 80);
  assert.equal(resultRes.json.data.grade, 'A');
});

test('Test 3: DELETE marks API is blocked (405) and preserves all marks', async () => {
  const anyMark = await Marks.findOne({ examId: unitExamId }).lean();
  assert.ok(anyMark);
  const beforeCount = await Marks.countDocuments({ examId: unitExamId });

  const res1 = await apiRequest('DELETE', `/exams/marks/${anyMark._id}`);
  assert.equal(res1.status, 405);
  assert.equal(res1.json.success, false);

  const res2 = await apiRequest('DELETE', `/exams/${unitExamId}/marks`);
  assert.equal(res2.status, 405);
  assert.equal(res2.json.success, false);

  const afterCount = await Marks.countDocuments({ examId: unitExamId });
  assert.equal(afterCount, beforeCount);
});

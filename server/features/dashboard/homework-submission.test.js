const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const app = require('../../index');
const { Homework } = require('./homework-model');
const { HomeworkSubmission } = require('./homework-submission-model');
const { Student } = require('../student/student-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-604-${Date.now()}`;
const authToken = jwt.sign(
  { id: 'test-principal-604', role: 'principal', name: 'Test Principal 604' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

let server;
let baseUrl;
const createdHomeworkIds = [];
const createdSubmissionIds = [];
const createdStudentIds = [];

function getOffsetDateYMD(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function apiRequest(method, endpoint, body) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  };
  if (body !== undefined) {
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
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (createdSubmissionIds.length) {
    await HomeworkSubmission.deleteMany({ _id: { $in: createdSubmissionIds } });
  }
  if (createdHomeworkIds.length) {
    await Homework.deleteMany({ _id: { $in: createdHomeworkIds } });
  }
  if (createdStudentIds.length) {
    await Student.deleteMany({ _id: { $in: createdStudentIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('STORY-604 Golden Tests 1-5: Submit, Duplicate Block, Edit Block, Teacher Check, Checked Submit Block & Overdue Submit', async () => {
  const studentA = await Student.create({
    admission_no: `ADM-${TEST_TAG}-A`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_TAG} Student A`,
    mobile: '9876543210',
    parent_name: 'Parent A',
    class_name: 'Class 1',
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(studentA._id);

  const homeworkRes = await apiRequest('POST', '/api/homework', {
    className: 'Class 1',
    subject: 'Maths',
    title: `${TEST_TAG} Maths Homework 1`,
    description: 'Solve 10 questions',
    dueDate: getOffsetDateYMD(2),
  });
  assert.equal(homeworkRes.status, 201);
  const homeworkId = homeworkRes.json.data._id;
  createdHomeworkIds.push(homeworkId);

  // Test 1: Submit Saves
  const submitRes = await apiRequest('POST', `/api/homework/${homeworkId}/submit`, {
    studentId: String(studentA._id),
    submitText: 'Ho gaya',
    submitLink: 'https://example.com/hw1',
  });
  assert.equal(submitRes.status, 201);
  assert.equal(submitRes.json.success, true);
  assert.equal(submitRes.json.data.status, 'Submitted');
  assert.equal(submitRes.json.data.submitText, 'Ho gaya');
  assert.equal(submitRes.json.data.studentName, `${TEST_TAG} Student A`);
  const submissionId = submitRes.json.data._id;
  createdSubmissionIds.push(submissionId);

  // Test 2: Duplicate Submit Blocked
  const dupRes = await apiRequest('POST', `/api/homework/${homeworkId}/submit`, {
    studentId: String(studentA._id),
    submitText: 'Dobara submit',
  });
  assert.equal(dupRes.status, 400);
  assert.equal(dupRes.json.success, false);
  assert.equal(dupRes.json.message, 'This homework has already been submitted.');

  const countAfterDup = await HomeworkSubmission.countDocuments({
    homeworkId,
    studentId: studentA._id,
  });
  assert.equal(countAfterDup, 1);

  // Test 3: Submit ke baad Edit Blocked
  const editRes = await apiRequest('PUT', `/api/homework/submission/${submissionId}`, {
    submitText: 'Edited text',
  });
  assert.equal(editRes.status, 400);
  assert.equal(editRes.json.success, false);
  assert.equal(editRes.json.message, 'You cannot edit after submitting.');

  // List submissions with ?studentId= filter
  const listRes = await apiRequest(
    'GET',
    `/api/homework/${homeworkId}/submissions?studentId=${studentA._id}`
  );
  assert.equal(listRes.status, 200);
  assert.equal(listRes.json.success, true);
  assert.equal(listRes.json.data.length, 1);
  assert.equal(listRes.json.stats.totalSubmissions, 1);
  assert.equal(listRes.json.stats.submittedCount, 1);
  assert.equal(listRes.json.stats.checkedCount, 0);

  // Test 4: Teacher Check Works
  const checkRes = await apiRequest('PUT', `/api/homework/submission/${submissionId}/check`, {
    remark: 'Good',
    marks: 9,
  });
  assert.equal(checkRes.status, 200);
  assert.equal(checkRes.json.success, true);
  assert.equal(checkRes.json.data.status, 'Checked');
  assert.equal(checkRes.json.data.remark, 'Good');
  assert.equal(checkRes.json.data.marks, 9);

  // Test 5: Checked ke baad Submit Blocked
  const afterCheckRes = await apiRequest('POST', `/api/homework/${homeworkId}/submit`, {
    studentId: String(studentA._id),
    submitText: 'Submit after check',
  });
  assert.equal(afterCheckRes.status, 400);
  assert.equal(afterCheckRes.json.success, false);
  assert.equal(afterCheckRes.json.message, 'You cannot submit a checked homework.');

  // Acceptance Criteria 7: Overdue Homework par bhi Submit allowed hai
  const overdueHomework = await Homework.create({
    className: 'Class 1',
    subject: 'Science',
    title: `${TEST_TAG} Overdue HW`,
    description: 'Overdue task',
    dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    status: 'Active',
  });
  createdHomeworkIds.push(overdueHomework._id);

  const overdueSubmitRes = await apiRequest(
    'POST',
    `/api/homework/${overdueHomework._id}/submit`,
    {
      studentId: String(studentA._id),
      submitText: 'Late submit ho gaya',
    }
  );
  assert.equal(overdueSubmitRes.status, 201);
  assert.equal(overdueSubmitRes.json.data.status, 'Submitted');
  createdSubmissionIds.push(overdueSubmitRes.json.data._id);
});

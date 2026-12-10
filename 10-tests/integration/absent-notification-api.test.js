const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const app = require('../../server/index');
const { Student } = require('../../server/features/student/student-model');
const { Attendance } = require('../../server/features/attendance/attendance-model');
const { AttendanceReminder } = require('../../server/features/attendance/attendance-reminder-model');
const { formatDateYMD, getTodayDateOnly } = require('../../server/features/attendance/attendance-validator');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_PREFIX = `TEST-303-${Date.now()}`;

let server;
let baseUrl;
let authToken;
let todayDate;
let todayYMD;

const createdStudentIds = [];
const createdAttendanceIds = [];

async function apiRequest(method, endpoint, body) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json };
}

test.before(async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  authToken = jwt.sign(
    { id: 'test-admin-id', role: 'admin', name: 'Test Admin' },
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

  todayDate = getTodayDateOnly();
  todayYMD = formatDateYMD(todayDate);
  const testClass = `${TEST_PREFIX}-Class`;

  // Student A: Absent
  const sA = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-A`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Student A`,
    mobile: '9876543210',
    parent_name: 'Parent A',
    class_name: testClass,
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(sA._id);

  // Student B: Present
  const sB = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-B`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Student B`,
    mobile: '9876543211',
    parent_name: 'Parent B',
    class_name: testClass,
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(sB._id);

  // Student C: Absent
  const sC = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-C`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Student C`,
    mobile: '9876543212',
    parent_name: 'Parent C',
    class_name: testClass,
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(sC._id);

  const attRecords = await Attendance.insertMany([
    { studentId: sA._id, className: testClass, date: todayDate, status: 'Absent', markedBy: 'Teacher' },
    { studentId: sB._id, className: testClass, date: todayDate, status: 'Present', markedBy: 'Teacher' },
    { studentId: sC._id, className: testClass, date: todayDate, status: 'Absent', markedBy: 'Teacher' },
  ]);
  for (const a of attRecords) {
    createdAttendanceIds.push(a._id);
  }
});

test.after(async () => {
  await AttendanceReminder.deleteMany({ studentId: { $in: createdStudentIds } });
  await Attendance.deleteMany({ _id: { $in: createdAttendanceIds } });
  await Student.deleteMany({ _id: { $in: createdStudentIds } });
  await mongoose.disconnect();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('STORY-303 Golden Tests 1 to 5 + History', async (t) => {
  const testClass = `${TEST_PREFIX}-Class`;
  const studentAId = String(createdStudentIds[0]);
  const studentBId = String(createdStudentIds[1]);
  const studentCId = String(createdStudentIds[2]);

  await t.test('Golden Test 1: Absent List returns only Absent students (A + C), excludes Present (B)', async () => {
    const { status, json } = await apiRequest(
      'GET',
      `/attendance/absent?date=${todayYMD}&class=${encodeURIComponent(testClass)}`
    );
    assert.equal(status, 200);
    assert.equal(json.success, true);
    assert.equal(json.data.length, 2);

    const names = json.data.map((d) => d.student_name);
    assert.ok(names.includes(`${TEST_PREFIX} Student A`));
    assert.ok(names.includes(`${TEST_PREFIX} Student C`));
    assert.ok(!names.includes(`${TEST_PREFIX} Student B`));
    assert.equal(json.stats.totalAbsent, 2);
  });

  await t.test('Golden Test 2: Single Alert creates AttendanceReminder DB entry with exact template', async () => {
    const { status, json } = await apiRequest('POST', `/attendance/notify/${studentAId}`, {
      date: todayYMD,
      channel: 'WhatsApp',
    });
    assert.equal(status, 201);
    assert.equal(json.success, true);
    assert.equal(json.message, 'Alert bhej diya');
    assert.equal(json.data.channel, 'WhatsApp');
    assert.equal(json.data.status, 'Sent');
    assert.ok(json.data.message.includes('Namaste, Parent A ji,'));
    assert.ok(json.data.message.includes(`${TEST_PREFIX} Student A (Class ${testClass})`));
    assert.ok(json.data.message.includes(`aaj ${todayYMD} ko School nahi aaya hai.`));

    const dbCount = await AttendanceReminder.countDocuments({ studentId: studentAId, date: todayDate });
    assert.equal(dbCount, 1);
  });

  await t.test('Golden Test 3: Duplicate Same Day Blocked with exact error message and no second DB entry', async () => {
    const { status, json } = await apiRequest('POST', `/attendance/notify/${studentAId}`, {
      date: todayYMD,
      channel: 'WhatsApp',
    });
    assert.equal(status, 400);
    assert.equal(json.success, false);
    assert.equal(json.message, 'Aaj Alert pehle hi bheja gaya hai');

    const dbCount = await AttendanceReminder.countDocuments({ studentId: studentAId, date: todayDate });
    assert.equal(dbCount, 1);
  });

  await t.test('Golden Test 5: Present student alert blocked and no DB entry created', async () => {
    const { status, json } = await apiRequest('POST', `/attendance/notify/${studentBId}`, {
      date: todayYMD,
      channel: 'WhatsApp',
    });
    assert.equal(status, 400);
    assert.equal(json.success, false);

    const dbCount = await AttendanceReminder.countDocuments({ studentId: studentBId });
    assert.equal(dbCount, 0);
  });

  await t.test('Golden Test 4: Bulk Alert enforces Max 50, alerts remaining Absent (C), skips A & B', async () => {
    const tooManyIds = Array.from({ length: 51 }, (_, i) => `id-${i}`);
    const overLimit = await apiRequest('POST', '/attendance/notify/bulk', {
      date: todayYMD,
      studentIds: tooManyIds,
    });
    assert.equal(overLimit.status, 400);
    assert.equal(overLimit.json.success, false);

    const bulkRes = await apiRequest('POST', '/attendance/notify/bulk', {
      date: todayYMD,
      className: testClass,
    });
    assert.equal(bulkRes.status, 200);
    assert.equal(bulkRes.json.success, true);
    assert.equal(bulkRes.json.data.sentCount, 1);
    assert.equal(bulkRes.json.data.skippedCount, 1);

    const cCount = await AttendanceReminder.countDocuments({ studentId: studentCId, date: todayDate });
    assert.equal(cCount, 1);
    const bCount = await AttendanceReminder.countDocuments({ studentId: studentBId });
    assert.equal(bCount, 0);
  });

  await t.test('GET /api/attendance/notify/history returns alert history for student', async () => {
    const { status, json } = await apiRequest(
      'GET',
      `/attendance/notify/history?studentId=${encodeURIComponent(studentAId)}`
    );
    assert.equal(status, 200);
    assert.equal(json.success, true);
    assert.equal(json.data.length, 1);
    assert.equal(json.data[0].channel, 'WhatsApp');
    assert.equal(json.data[0].status, 'Sent');
  });
});

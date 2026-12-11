const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const app = require('../../index');
const { Notice } = require('./notice-model');
const { Homework } = require('./homework-model');
const { Notification } = require('./notification-model');
const { Student } = require('../student/student-model');
const { Enquiry } = require('../enquiry/enquiry-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-605-${Date.now()}`;
const authToken = jwt.sign(
  { id: 'test-principal-605', role: 'principal', name: 'Test Principal 605' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

let server;
let baseUrl;
const createdNoticeIds = [];
const createdHomeworkIds = [];
const createdNotificationIds = [];
const createdStudentIds = [];
const createdEnquiryIds = [];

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
  if (createdNotificationIds.length) {
    await Notification.deleteMany({ _id: { $in: createdNotificationIds } });
  }
  if (createdNoticeIds.length) {
    await Notice.deleteMany({ _id: { $in: createdNoticeIds } });
  }
  if (createdHomeworkIds.length) {
    await Homework.deleteMany({ _id: { $in: createdHomeworkIds } });
  }
  if (createdStudentIds.length) {
    await Student.deleteMany({ _id: { $in: createdStudentIds } });
  }
  if (createdEnquiryIds.length) {
    await Enquiry.deleteMany({ _id: { $in: createdEnquiryIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1 & 2: Notice & Homework Correction creates new entry, preserves original, blocks empty reason', async () => {
  // Create Notice Holiday
  const noticeRes = await apiRequest('POST', '/api/notices', {
    title: `${TEST_TAG} Holiday`,
    message: 'School 9 baje khulega',
    className: 'All',
    priority: 'Important',
  });
  assert.equal(noticeRes.status, 201);
  const originalNoticeId = noticeRes.json.data._id;
  createdNoticeIds.push(originalNoticeId);

  // Test 2: Correction without reason blocked
  const noReasonRes = await apiRequest('POST', '/api/notices/correction', {
    refId: originalNoticeId,
    message: 'School 10 baje khulega',
    reason: '   ',
  });
  assert.equal(noReasonRes.status, 400);
  assert.equal(noReasonRes.json.success, false);
  assert.equal(noReasonRes.json.message, 'Reason required for correction');

  const countBefore = await Notice.countDocuments({ linkedId: originalNoticeId });
  assert.equal(countBefore, 0);

  // Test 1: Correction with reason creates new entry, original untouched
  const corrRes = await apiRequest('POST', '/api/notices/correction', {
    refId: originalNoticeId,
    message: 'School 10 baje khulega',
    reason: 'Galat time likha tha',
    correctedBy: 'Principal',
  });
  assert.equal(corrRes.status, 201);
  assert.equal(corrRes.json.success, true);
  assert.equal(corrRes.json.data.type, 'correction');
  assert.equal(corrRes.json.data.linkedId, originalNoticeId);
  assert.equal(corrRes.json.data.reason, 'Galat time likha tha');
  assert.equal(corrRes.json.data.message, 'School 10 baje khulega');
  createdNoticeIds.push(corrRes.json.data._id);

  // Original still in DB unchanged
  const origInDb = await Notice.findById(originalNoticeId);
  assert.ok(origInDb);
  assert.equal(origInDb.message, 'School 9 baje khulega');
  assert.equal(origInDb.type, 'original');

  // List shows corrected version, not superseded original
  const listRes = await apiRequest('GET', '/api/notices');
  assert.equal(listRes.status, 200);
  const oursInList = listRes.json.data.filter((n) => n.title === `${TEST_TAG} Holiday`);
  assert.equal(oursInList.length, 1);
  assert.equal(oursInList[0]._id, corrRes.json.data._id);
  assert.equal(oursInList[0].message, 'School 10 baje khulega');

  // Ledger / history shows both original + correction
  const histRes = await apiRequest('GET', `/api/notices/correction/history?refId=${originalNoticeId}`);
  assert.equal(histRes.status, 200);
  assert.equal(histRes.json.data.length, 2);
  assert.equal(histRes.json.data[0].type, 'original');
  assert.equal(histRes.json.data[1].type, 'correction');

  // Homework correction
  const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const hwRes = await apiRequest('POST', '/api/homework', {
    className: 'Class 5',
    subject: 'Maths',
    title: `${TEST_TAG} Maths Homework 1`,
    description: 'Solve Q1 to Q5',
    dueDate: tomorrow,
  });
  assert.equal(hwRes.status, 201);
  const originalHwId = hwRes.json.data._id;
  createdHomeworkIds.push(originalHwId);

  const hwNoReason = await apiRequest('POST', '/api/homework/correction', {
    refId: originalHwId,
    description: 'Solve Q1 to Q10',
    reason: '',
  });
  assert.equal(hwNoReason.status, 400);
  assert.equal(hwNoReason.json.message, 'Reason required for correction');

  const hwCorr = await apiRequest('POST', '/api/homework/correction', {
    refId: originalHwId,
    description: 'Solve Q1 to Q10',
    reason: 'Extra questions added',
  });
  assert.equal(hwCorr.status, 201);
  assert.equal(hwCorr.json.data.type, 'correction');
  assert.equal(hwCorr.json.data.linkedId, originalHwId);
  createdHomeworkIds.push(hwCorr.json.data._id);
});

test('Test 3: Delete blocked for Notice and Homework', async () => {
  const noticeId = createdNoticeIds[0];
  const hwId = createdHomeworkIds[0];

  const delNotice = await apiRequest('DELETE', `/api/notices/${noticeId}`);
  assert.equal(delNotice.status, 405);
  assert.equal(delNotice.json.success, false);

  const delHw = await apiRequest('DELETE', `/api/homework/${hwId}`);
  assert.equal(delHw.status, 405);
  assert.equal(delHw.json.success, false);
});

test('Test 4, 5 & 6: Single Notification, Duplicate Blocked, Bulk Max 50', async () => {
  // Create a Student A
  const enq = await Enquiry.create({
    student_name: `${TEST_TAG} Student A`,
    parent_name: 'Ramesh Sharma',
    mobile: '9876543210',
    class_seeking: 'Class 5',
    source: 'Walk-in',
  });
  createdEnquiryIds.push(enq._id);

  const studentA = await Student.create({
    admission_no: `${TEST_TAG}-ADM-1`,
    enquiryId: enq._id,
    student_name: `${TEST_TAG} Student A`,
    mobile: '9876543210',
    parent_name: 'Ramesh Sharma',
    class_name: 'Class 5',
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(studentA._id);

  const noticeId = createdNoticeIds[1]; // Corrected notice
  const hwId = createdHomeworkIds[1]; // Corrected homework

  // Test 4: Single Notice Notification
  const notifyNoticeRes = await apiRequest('POST', `/api/notices/${noticeId}/notify`, {
    studentId: String(studentA._id),
  });
  assert.equal(notifyNoticeRes.status, 201);
  assert.equal(notifyNoticeRes.json.success, true);
  assert.equal(notifyNoticeRes.json.data.type, 'Notice');
  assert.equal(notifyNoticeRes.json.data.channel, 'WhatsApp');
  assert.equal(notifyNoticeRes.json.data.status, 'Sent');
  assert.match(notifyNoticeRes.json.data.message, /Hello Ramesh Sharma/);
  assert.match(notifyNoticeRes.json.data.message, /School Notice:/);
  createdNotificationIds.push(notifyNoticeRes.json.data._id);

  // Test 5: Duplicate Notice Notification blocked
  const dupNoticeRes = await apiRequest('POST', `/api/notices/${noticeId}/notify`, {
    studentId: String(studentA._id),
  });
  assert.equal(dupNoticeRes.status, 409);
  assert.equal(dupNoticeRes.json.success, false);
  assert.equal(dupNoticeRes.json.message, 'Notification has already been sent.');

  const countNoticeNotif = await Notification.countDocuments({
    type: 'Notice',
    refId: noticeId,
    studentId: studentA._id,
  });
  assert.equal(countNoticeNotif, 1);

  // Single Homework Notification
  const notifyHwRes = await apiRequest('POST', `/api/homework/${hwId}/notify`, {
    studentId: String(studentA._id),
  });
  assert.equal(notifyHwRes.status, 201);
  assert.equal(notifyHwRes.json.data.type, 'Homework');
  assert.match(notifyHwRes.json.data.message, /has been assigned homework:/);
  assert.match(notifyHwRes.json.data.message, /Maths - /);
  createdNotificationIds.push(notifyHwRes.json.data._id);

  // Test 6: Bulk Max 50 blocked when > 50 studentIds passed
  const fake51Ids = Array.from({ length: 51 }, () => new mongoose.Types.ObjectId().toString());
  const bulk51Res = await apiRequest('POST', `/api/notices/${noticeId}/notify`, {
    studentIds: fake51Ids,
  });
  assert.equal(bulk51Res.status, 400);
  assert.equal(bulk51Res.json.success, false);
  assert.equal(bulk51Res.json.error.code, 'BULK_LIMIT_EXCEEDED');

  // Notification history returns entries & stats
  const notifHist = await apiRequest('GET', `/api/notices/notify/history?refId=${noticeId}`);
  assert.equal(notifHist.status, 200);
  assert.equal(notifHist.json.success, true);
  assert.ok(notifHist.json.data.length >= 1);
  assert.ok(typeof notifHist.json.stats.totalCorrections === 'number');
  assert.ok(typeof notifHist.json.stats.totalNotifications === 'number');
  assert.ok(typeof notifHist.json.stats.pendingNotify === 'number');
});

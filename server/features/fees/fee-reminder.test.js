const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const app = require('../../index');
const { Student } = require('../student/student-model');
const { FeeStructure } = require('./fee-structure-model');
const { FeePayment } = require('./fee-payment-model');
const { FeeReminder } = require('./fee-reminder-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_PREFIX = `TEST-203-${Date.now()}`;

let server;
let baseUrl;
let authToken;

const createdStudentIds = [];
const createdFeeStructureIds = [];
const createdPaymentIds = [];
const createdReminderIds = [];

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

  const testClass = `${TEST_PREFIX}-Class`;
  const feeStructure = await FeeStructure.create({
    className: testClass,
    academicYear: '2026-27',
    feeItems: [{ name: 'Tuition', amount: 5000, type: 'monthly' }],
    totalAmount: 5000,
    isActive: true,
  });
  createdFeeStructureIds.push(feeStructure._id);

  // Student 1: Due 3000 (Paid 2000 out of 5000)
  const s1 = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-1`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Due Student 1`,
    mobile: '9876543210',
    parent_name: 'Parent One',
    class_name: testClass,
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(s1._id);

  const p1 = await FeePayment.create({
    studentId: s1._id,
    feeStructureId: feeStructure._id,
    amountPaid: 2000,
    paymentMode: 'Cash',
    receiptNo: `${TEST_PREFIX}-REC-1`,
  });
  createdPaymentIds.push(p1._id);

  // Student 2: Due 5000 (Paid 0 out of 5000)
  const s2 = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-2`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Due Student 2`,
    mobile: '9876543211',
    parent_name: 'Parent Two',
    class_name: testClass,
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(s2._id);

  // Student 3: Due 0 (Paid 5000 out of 5000)
  const s3 = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-3`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Paid Student 3`,
    mobile: '9876543212',
    parent_name: 'Parent Three',
    class_name: testClass,
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(s3._id);

  const p3 = await FeePayment.create({
    studentId: s3._id,
    feeStructureId: feeStructure._id,
    amountPaid: 5000,
    paymentMode: 'UPI',
    receiptNo: `${TEST_PREFIX}-REC-3`,
  });
  createdPaymentIds.push(p3._id);
});

test.after(async () => {
  await FeeReminder.deleteMany({ studentId: { $in: createdStudentIds } });
  await FeePayment.deleteMany({ _id: { $in: createdPaymentIds } });
  await Student.deleteMany({ _id: { $in: createdStudentIds } });
  await FeeStructure.deleteMany({ _id: { $in: createdFeeStructureIds } });
  if (createdReminderIds.length > 0) {
    await FeeReminder.deleteMany({ _id: { $in: createdReminderIds } });
  }
  await mongoose.disconnect();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/fees/due returns only due students and excludes 0-due students', async () => {
  const testClass = `${TEST_PREFIX}-Class`;
  const { status, json } = await apiRequest(
    'GET',
    `/fees/due?class=${encodeURIComponent(testClass)}`
  );
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.length, 2);

  const names = json.data.map((d) => d.student_name);
  assert.ok(names.includes(`${TEST_PREFIX} Due Student 1`));
  assert.ok(names.includes(`${TEST_PREFIX} Due Student 2`));
  assert.ok(!names.includes(`${TEST_PREFIX} Paid Student 3`));

  // minDue filter
  const minDueRes = await apiRequest(
    'GET',
    `/fees/due?class=${encodeURIComponent(testClass)}&minDue=4000`
  );
  assert.equal(minDueRes.status, 200);
  assert.equal(minDueRes.json.data.length, 1);
  assert.equal(minDueRes.json.data[0].dueAmount, 5000);
});

test('POST /api/fees/reminder/:studentId rejects 0-due student', async () => {
  const paidStudentId = String(createdStudentIds[2]);
  const { status, json } = await apiRequest('POST', `/fees/reminder/${paidStudentId}`, {});
  assert.equal(status, 400);
  assert.equal(json.success, false);
});

test('POST /api/fees/reminder/:studentId sends reminder once per day and blocks duplicate same day', async () => {
  const dueStudent1Id = String(createdStudentIds[0]);

  const first = await apiRequest('POST', `/fees/reminder/${dueStudent1Id}`, {});
  assert.equal(first.status, 201);
  assert.equal(first.json.success, true);
  assert.equal(first.json.data.channel, 'WhatsApp');
  assert.equal(first.json.data.status, 'Sent');
  assert.equal(first.json.data.dueAmount, 3000);
  createdReminderIds.push(first.json.data._id);

  const second = await apiRequest('POST', `/fees/reminder/${dueStudent1Id}`, {});
  assert.equal(second.status, 400);
  assert.equal(second.json.success, false);
  assert.equal(second.json.message, 'Reminder has already been sent today.');
});

test('POST /api/fees/reminder/bulk enforces max 50 and skips already-reminded-today students', async () => {
  const tooManyIds = Array.from({ length: 51 }, (_, i) => `id-${i}`);
  const overLimit = await apiRequest('POST', '/fees/reminder/bulk', { studentIds: tooManyIds });
  assert.equal(overLimit.status, 400);
  assert.equal(overLimit.json.success, false);

  const testClass = `${TEST_PREFIX}-Class`;
  const bulkRes = await apiRequest('POST', '/fees/reminder/bulk', { className: testClass });
  assert.equal(bulkRes.status, 200);
  assert.equal(bulkRes.json.success, true);
  assert.equal(bulkRes.json.data.sentCount, 1);
  assert.equal(bulkRes.json.data.skippedCount, 1);
});

test('GET /api/fees/reminder/history returns reminder history for student', async () => {
  const dueStudent1Id = String(createdStudentIds[0]);
  const { status, json } = await apiRequest(
    'GET',
    `/fees/reminder/history?studentId=${encodeURIComponent(dueStudent1Id)}`
  );
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.length, 1);
  assert.equal(json.data[0].channel, 'WhatsApp');
  assert.equal(json.data[0].status, 'Sent');
});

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

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_PREFIX = `TEST-204-${Date.now()}`;

let server;
let baseUrl;
let authToken;

const createdStudentIds = [];
const createdFeeStructureIds = [];
const createdPaymentIds = [];

const classA = `${TEST_PREFIX}-ClassA`;
const classB = `${TEST_PREFIX}-ClassB`;

async function apiRequest(method, endpoint) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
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

  const fsA = await FeeStructure.create({
    className: classA,
    academicYear: '2026-27',
    feeItems: [{ name: 'Tuition', amount: 5000, type: 'monthly' }],
    totalAmount: 5000,
    isActive: true,
  });
  const fsB = await FeeStructure.create({
    className: classB,
    academicYear: '2026-27',
    feeItems: [{ name: 'Tuition', amount: 4000, type: 'monthly' }],
    totalAmount: 4000,
    isActive: true,
  });
  createdFeeStructureIds.push(fsA._id, fsB._id);

  // Student 1 (ClassA): Paid 5000 (Full paid, Cash, today)
  const s1 = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-1`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Paid Student`,
    mobile: '9876543210',
    parent_name: 'Parent One',
    class_name: classA,
    section: 'A',
    status: 'active',
  });
  // Student 2 (ClassB): Paid 1500 out of 4000 (Due 2500, UPI, today)
  const s2 = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-2`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Partial Student`,
    mobile: '9876543211',
    parent_name: 'Parent Two',
    class_name: classB,
    section: 'A',
    status: 'active',
  });
  createdStudentIds.push(s1._id, s2._id);

  const now = new Date();
  const p1 = await FeePayment.create({
    studentId: s1._id,
    feeStructureId: fsA._id,
    amountPaid: 5000,
    paymentMode: 'Cash',
    receiptNo: `${TEST_PREFIX}-REC-1`,
    paymentDate: now,
  });
  const p2 = await FeePayment.create({
    studentId: s2._id,
    feeStructureId: fsB._id,
    amountPaid: 1500,
    paymentMode: 'UPI',
    receiptNo: `${TEST_PREFIX}-REC-2`,
    paymentDate: now,
  });
  createdPaymentIds.push(p1._id, p2._id);
});

test.after(async () => {
  if (createdPaymentIds.length > 0) {
    await FeePayment.deleteMany({ _id: { $in: createdPaymentIds } });
  }
  if (createdStudentIds.length > 0) {
    await Student.deleteMany({ _id: { $in: createdStudentIds } });
  }
  if (createdFeeStructureIds.length > 0) {
    await FeeStructure.deleteMany({ _id: { $in: createdFeeStructureIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('GET /api/fees/report/summary returns summary metrics and validates date range', async () => {
  const res = await apiRequest('GET', '/fees/report/summary');
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);
  assert.equal(typeof res.json.data.totalCollection, 'number');
  assert.equal(typeof res.json.data.totalDue, 'number');
  assert.equal(typeof res.json.data.totalStudents, 'number');
  assert.equal(typeof res.json.data.paidCount, 'number');
  assert.equal(typeof res.json.data.dueCount, 'number');
  assert.ok(res.json.data.totalCollection >= 6500);

  const badRes = await apiRequest('GET', '/fees/report/summary?from=2026-12-10&to=2026-12-01');
  assert.equal(badRes.status, 400);
  assert.equal(badRes.json.success, false);
});

test('GET /api/fees/report/daily returns today collection list and total', async () => {
  const res = await apiRequest('GET', '/fees/report/daily');
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);
  assert.ok(Array.isArray(res.json.data.payments));

  const ours = res.json.data.payments.filter((p) =>
    String(p.receiptNo || '').startsWith(TEST_PREFIX)
  );
  assert.equal(ours.length, 2);
  const ourTotal = ours.reduce((sum, p) => sum + p.amountPaid, 0);
  assert.equal(ourTotal, 6500);
});

test('GET /api/fees/report/class-wise matches summary totalCollection', async () => {
  const [summaryRes, classRes] = await Promise.all([
    apiRequest('GET', '/fees/report/summary'),
    apiRequest('GET', '/fees/report/class-wise'),
  ]);

  assert.equal(summaryRes.status, 200);
  assert.equal(classRes.status, 200);
  assert.equal(classRes.json.success, true);

  const classes = classRes.json.data.classes;
  assert.ok(Array.isArray(classes));

  const sumOfClasses = Math.round(
    classes.reduce((sum, c) => sum + c.totalCollection, 0) * 100
  ) / 100;
  assert.equal(sumOfClasses, summaryRes.json.data.totalCollection);

  const rowA = classes.find((c) => c.className === classA);
  const rowB = classes.find((c) => c.className === classB);
  assert.ok(rowA);
  assert.ok(rowB);
  assert.equal(rowA.totalCollection, 5000);
  assert.equal(rowA.totalDue, 0);
  assert.equal(rowB.totalCollection, 1500);
  assert.equal(rowB.totalDue, 2500);
});

test('GET /api/fees/report/mode-wise returns Cash, UPI, Card totals matching summary', async () => {
  const [summaryRes, modeRes] = await Promise.all([
    apiRequest('GET', '/fees/report/summary'),
    apiRequest('GET', '/fees/report/mode-wise'),
  ]);

  assert.equal(modeRes.status, 200);
  assert.equal(modeRes.json.success, true);

  const modes = modeRes.json.data.modes;
  assert.ok(Array.isArray(modes));
  const modeNames = modes.map((m) => m.paymentMode);
  assert.ok(modeNames.includes('Cash'));
  assert.ok(modeNames.includes('UPI'));
  assert.ok(modeNames.includes('Card'));

  const sumOfModes = Math.round(
    modes.reduce((sum, m) => sum + m.totalAmount, 0) * 100
  ) / 100;
  assert.equal(sumOfModes, summaryRes.json.data.totalCollection);
});

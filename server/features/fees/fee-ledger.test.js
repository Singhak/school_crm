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
const TEST_PREFIX = `TEST-205-${Date.now()}`;

let server;
let baseUrl;
let authToken;

let studentA;
let feeStructureA;
let payment1;
let payment2;
const createdPaymentIds = [];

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
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  authToken = jwt.sign(
    { id: 'test-admin-205', role: 'admin', name: 'Test Admin 205' },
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

  feeStructureA = await FeeStructure.create({
    className: `${TEST_PREFIX}-Class`,
    academicYear: '2026-27',
    feeItems: [{ name: 'Tuition', amount: 5000, type: 'monthly' }],
    totalAmount: 5000,
    isActive: true,
  });

  studentA = await Student.create({
    admission_no: `${TEST_PREFIX}-ADM-1`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `${TEST_PREFIX} Student A`,
    parent_name: 'Parent A',
    mobile: '9876543210',
    class_name: `${TEST_PREFIX}-Class`,
    section: 'A',
  });

  payment1 = await FeePayment.create({
    studentId: studentA._id,
    feeStructureId: feeStructureA._id,
    type: 'payment',
    amountPaid: 3000,
    paymentMode: 'Cash',
    receiptNo: `${TEST_PREFIX}-REC-001`,
    paymentDate: new Date('2026-04-01T10:00:00Z'),
    remark: 'First installment',
    collectedBy: 'Accountant',
  });
  createdPaymentIds.push(payment1._id);

  payment2 = await FeePayment.create({
    studentId: studentA._id,
    feeStructureId: feeStructureA._id,
    type: 'payment',
    amountPaid: 1000,
    paymentMode: 'UPI',
    receiptNo: `${TEST_PREFIX}-REC-002`,
    paymentDate: new Date('2026-04-05T10:00:00Z'),
    remark: 'Second installment',
    collectedBy: 'Accountant',
  });
  createdPaymentIds.push(payment2._id);
});

test.after(async () => {
  if (studentA && studentA._id) {
    await FeePayment.deleteMany({ studentId: studentA._id });
    await Student.deleteMany({ _id: studentA._id });
  }
  if (feeStructureA && feeStructureA._id) {
    await FeeStructure.deleteMany({ _id: feeStructureA._id });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1 - Ledger shows running balance in date-wise order', async () => {
  const { status, json } = await apiRequest('GET', `/students/${studentA._id}/fees/ledger`);
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.totalFee, 5000);
  assert.equal(json.data.totalPaid, 4000);
  assert.equal(json.data.dueAmount, 1000);
  assert.equal(json.data.entries.length, 2);

  assert.equal(json.data.entries[0].receiptNo, `${TEST_PREFIX}-REC-001`);
  assert.equal(json.data.entries[0].runningBalance, 2000);

  assert.equal(json.data.entries[1].receiptNo, `${TEST_PREFIX}-REC-002`);
  assert.equal(json.data.entries[1].runningBalance, 1000);
});

test('Test 2 - Receipt reprint returns same receiptNo and does not create new entry', async () => {
  const beforeCount = await FeePayment.countDocuments({ studentId: studentA._id });

  const { status, json } = await apiRequest(
    'GET',
    `/fees/receipt/${encodeURIComponent(payment1.receiptNo)}`
  );
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.data.receiptNo, `${TEST_PREFIX}-REC-001`);
  assert.equal(json.data.amountPaid, 3000);

  const afterCount = await FeePayment.countDocuments({ studentId: studentA._id });
  assert.equal(afterCount, beforeCount);
});

test('Test 5 - Correction without reason is blocked with exact error message', async () => {
  const { status, json } = await apiRequest('POST', '/fees/correction', {
    originalReceiptNo: payment2.receiptNo,
    correctionAmount: -500,
    reason: '   ',
    remark: 'Missing reason',
  });
  assert.equal(status, 400);
  assert.equal(json.success, false);
  assert.equal(json.message, 'Reason required for correction');
});

test('Test 3 - Correction entry updates due and preserves original payment', async () => {
  const { status, json } = await apiRequest('POST', '/fees/correction', {
    originalReceiptNo: payment2.receiptNo,
    correctionAmount: -500,
    reason: 'Wrong amount entered',
    remark: '1000 ki jagah 500 honi chahiye thi',
  });

  assert.equal(status, 201);
  assert.equal(json.success, true);
  assert.equal(json.data.dueAmount, 1500);
  assert.equal(json.data.totalPaid, 3500);
  assert.equal(json.data.correction.type, 'correction');
  assert.equal(json.data.correction.amountPaid, -500);
  assert.equal(json.data.correction.linkedReceiptNo, payment2.receiptNo);
  assert.equal(json.data.correction.reason, 'Wrong amount entered');

  const ledgerRes = await apiRequest('GET', `/students/${studentA._id}/fees/ledger`);
  assert.equal(ledgerRes.status, 200);
  assert.equal(ledgerRes.json.data.entries.length, 3);
  assert.equal(ledgerRes.json.data.dueAmount, 1500);
  assert.equal(ledgerRes.json.data.entries[2].type, 'correction');
  assert.equal(ledgerRes.json.data.entries[2].runningBalance, 1500);

  const origStillExists = await FeePayment.findById(payment2._id);
  assert.ok(origStillExists);
  assert.equal(origStillExists.amountPaid, 1000);

  const historyRes = await apiRequest(
    'GET',
    `/fees/correction/history?studentId=${studentA._id}`
  );
  assert.equal(historyRes.status, 200);
  assert.equal(historyRes.json.data.length, 1);
  assert.equal(historyRes.json.data[0].reason, 'Wrong amount entered');
  assert.equal(historyRes.json.data[0].correctedBy, 'Test Admin 205');
});

test('Test 4 - Direct API delete payment is blocked', async () => {
  const del1 = await apiRequest('DELETE', `/fees/payments/${payment1._id}`);
  assert.equal(del1.status, 405);
  assert.equal(del1.json.success, false);

  const del2 = await apiRequest('DELETE', `/fees/payment/${payment1._id}`);
  assert.equal(del2.status, 405);
  assert.equal(del2.json.success, false);

  const stillThere = await FeePayment.findById(payment1._id);
  assert.ok(stillThere);
});

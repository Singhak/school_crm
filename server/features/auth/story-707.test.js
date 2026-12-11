const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
require('dotenv').config();
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../../index');
const { User } = require('./user-model');
const { Student } = require('../student/student-model');
const { FeePayment } = require('../fees/fee-payment-model');
const { FeeStructure } = require('../fees/fee-structure-model');
const { Enquiry } = require('../enquiry/enquiry-model');
const { Exam } = require('../exams/exam-model');
const { Marks } = require('../exams/marks-model');
const { Notice } = require('../dashboard/notice-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function signToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      name: user.name,
      email: user.email || '',
      mobile: user.mobile || '',
      role: user.role,
      schoolId: user.schoolId ? String(user.schoolId) : null,
    },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
}

async function request(server, method, urlPath, token, body) {
  const port = server.address().port;
  const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function runGoldenTests() {
  const uri =
    process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));

  const createdIds = {
    users: [],
    students: [],
    feeStructures: [],
    feePayments: [],
    enquiries: [],
    exams: [],
    notices: [],
  };

  try {
    const ts = Date.now().toString().slice(-6);
    const accountantUser = await User.create({
      name: 'Ramesh',
      mobile: `9300${ts}`,
      role: 'Accountant',
      isActive: true,
    });
    const receptionistUser = await User.create({
      name: 'Suresh',
      mobile: `9400${ts}`,
      role: 'Receptionist',
      isActive: true,
    });
    createdIds.users.push(accountantUser._id, receptionistUser._id);

    const accountantToken = signToken(accountantUser);
    const receptionistToken = signToken(receptionistUser);

    const student = await Student.create({
      enquiryId: new mongoose.Types.ObjectId(),
      student_name: `Student A ${ts}`,
      parent_name: 'Parent A',
      mobile: `9500${ts}`,
      class_name: '5th',
      section: 'A',
      admission_no: `ADM707-${ts}`,
      status: 'active',
    });
    createdIds.students.push(student._id);

    const feeStructure = await FeeStructure.create({
      className: '5th',
      feeItems: [{ name: 'Tuition Fee', amount: 5000 }],
      totalAmount: 5000,
      academicYear: '2026-27',
    });
    createdIds.feeStructures.push(feeStructure._id);

    const exam = await Exam.create({
      name: `Unit Test ${ts}`,
      className: '5th',
      academicYear: '2026-27',
      subjects: [{ subject: 'Math', totalMarks: 100 }],
      status: 'Draft',
    });
    createdIds.exams.push(exam._id);

    // Test 1: Accountant Can Collect Fees
    const beforeSummary = await request(server, 'GET', '/api/accountant/summary', accountantToken);
    assert.strictEqual(beforeSummary.status, 200, 'Accountant summary should return 200');
    const beforeCollected = Number(beforeSummary.json?.data?.stats?.collectedToday || 0);

    const collectRes = await request(server, 'POST', '/api/fees/collect', accountantToken, {
      studentId: String(student._id),
      amountPaid: 2000,
      paymentMode: 'Cash',
      remark: 'Test 707 payment',
    });
    assert.ok(
      collectRes.status === 201 || collectRes.status === 200,
      `Accountant fee collect should succeed, got ${collectRes.status}: ${JSON.stringify(collectRes.json)}`
    );
    const createdPaymentId =
      collectRes.json?.data?.payment?._id || collectRes.json?.data?._id || collectRes.json?.data?.id;
    const receiptNo =
      collectRes.json?.data?.payment?.receiptNo ||
      collectRes.json?.data?.receipt?.receiptNo ||
      collectRes.json?.data?.receiptNo;
    assert.ok(receiptNo, 'Receipt number should be generated');
    if (createdPaymentId) createdIds.feePayments.push(createdPaymentId);

    const afterSummary = await request(server, 'GET', '/api/accountant/summary', accountantToken);
    assert.strictEqual(afterSummary.status, 200);
    const afterCollected = Number(afterSummary.json?.data?.stats?.collectedToday || 0);
    assert.ok(
      afterCollected >= beforeCollected + 2000,
      `Collected Today should increase by 2000 (before=${beforeCollected}, after=${afterCollected})`
    );
    console.log('PASS: Test 1 - Accountant Can Collect Fees');

    // Test 2: Accountant Cannot Do Marks Entry
    const marksBefore = await Marks.countDocuments({ examId: exam._id });
    const marksRes = await request(
      server,
      'POST',
      `/api/exams/${exam._id}/marks`,
      accountantToken,
      {
        subject: 'Math',
        maxMarks: 100,
        entries: [{ studentId: String(student._id), marksObtained: 85 }],
      }
    );
    assert.strictEqual(marksRes.status, 403, `Expected 403 for Accountant marks entry, got ${marksRes.status}`);
    const marksAfter = await Marks.countDocuments({ examId: exam._id });
    assert.strictEqual(marksAfter, marksBefore, 'No marks DB entry should be created');
    console.log('PASS: Test 2 - Accountant Cannot Do Marks Entry');

    // Test 3: Receptionist Can Add Enquiry
    const enqRes = await request(server, 'POST', '/api/enquiries', receptionistToken, {
      student_name: `Enquiry Student ${ts}`,
      class_seeking: '6th',
      parent_name: 'Parent B',
      mobile: `9600${ts}`,
      source: 'Walk-in',
    });
    assert.strictEqual(
      enqRes.status,
      201,
      `Receptionist add enquiry should return 201, got ${enqRes.status}: ${JSON.stringify(enqRes.json)}`
    );
    const createdEnqId = enqRes.json?.data?._id || enqRes.json?.data?.id;
    assert.ok(createdEnqId, 'Enquiry DB entry should be created');
    createdIds.enquiries.push(createdEnqId);

    const recSummary = await request(server, 'GET', '/api/receptionist/summary', receptionistToken);
    assert.strictEqual(recSummary.status, 200);
    const foundEnq = (recSummary.json?.data?.enquiries || []).find((e) => e.id === String(createdEnqId));
    assert.ok(foundEnq, 'Created enquiry should appear in Receptionist summary list');
    console.log('PASS: Test 3 - Receptionist Can Add Enquiry');

    // Test 4: Receptionist Cannot Collect Fees
    const paymentsBefore = await FeePayment.countDocuments({ studentId: student._id });
    const recCollectRes = await request(server, 'POST', '/api/fees/collect', receptionistToken, {
      studentId: String(student._id),
      amountPaid: 1000,
      paymentMode: 'Cash',
    });
    assert.strictEqual(
      recCollectRes.status,
      403,
      `Expected 403 for Receptionist fee collect, got ${recCollectRes.status}`
    );
    const paymentsAfter = await FeePayment.countDocuments({ studentId: student._id });
    assert.strictEqual(paymentsAfter, paymentsBefore, 'No receipt should be created for Receptionist');
    console.log('PASS: Test 4 - Receptionist Cannot Collect Fees');

    // Test 5: Receptionist Cannot Assign Teacher
    const assignRes = await request(server, 'POST', '/api/teachers/assign', receptionistToken, {
      teacherId: String(receptionistUser._id),
      className: '5th',
      subject: 'Science',
    });
    assert.strictEqual(
      assignRes.status,
      403,
      `Expected 403 for Receptionist teacher assign, got ${assignRes.status}`
    );
    console.log('PASS: Test 5 - Receptionist Cannot Assign Teacher');

    // Test 6: Accountant Cannot Create Notice
    const noticesBefore = await Notice.countDocuments({});
    const noticeRes = await request(server, 'POST', '/api/notices', accountantToken, {
      title: 'Unauthorized Notice',
      message: 'Accountant should not create notices.',
    });
    assert.strictEqual(
      noticeRes.status,
      403,
      `Expected 403 for Accountant notice create, got ${noticeRes.status}`
    );
    const noticesAfter = await Notice.countDocuments({});
    assert.strictEqual(noticesAfter, noticesBefore, 'No notice should be created by Accountant');
    console.log('PASS: Test 6 - Accountant Cannot Create Notice');

    // Test 7: UI Premium + English Only
    const accountantUi = fs.readFileSync(
      path.resolve(__dirname, '../../../client/src/pages/AccountantDashboard.jsx'),
      'utf8'
    );
    const receptionistUi = fs.readFileSync(
      path.resolve(__dirname, '../../../client/src/pages/ReceptionistDashboard.jsx'),
      'utf8'
    );
    assert.ok(accountantUi.includes('Collected Today'), 'Accountant UI missing Collected Today');
    assert.ok(accountantUi.includes('Pending Today'), 'Accountant UI missing Pending Today');
    assert.ok(accountantUi.includes('Due This Month'), 'Accountant UI missing Due This Month');
    assert.ok(accountantUi.includes('Receipts Today'), 'Accountant UI missing Receipts Today');
    assert.ok(accountantUi.includes('Collect Fees'), 'Accountant UI missing Collect Fees');
    assert.ok(accountantUi.includes('Print Receipt'), 'Accountant UI missing Print Receipt');
    assert.ok(accountantUi.includes('Send Reminder'), 'Accountant UI missing Send Reminder');

    assert.ok(receptionistUi.includes('New Enquiries Today'), 'Receptionist UI missing New Enquiries Today');
    assert.ok(receptionistUi.includes('Follow-up Pending'), 'Receptionist UI missing Follow-up Pending');
    assert.ok(receptionistUi.includes('Admissions Today'), 'Receptionist UI missing Admissions Today');
    assert.ok(receptionistUi.includes('Calls Pending'), 'Receptionist UI missing Calls Pending');
    assert.ok(receptionistUi.includes('Add Enquiry'), 'Receptionist UI missing Add Enquiry');
    assert.ok(receptionistUi.includes('Follow-up Call'), 'Receptionist UI missing Follow-up Call');

    const bannedHinglish = ['chahiye', 'karo', 'nahi', 'ho gaya', 'bhejo', 'dikhe', 'mat karo'];
    for (const word of bannedHinglish) {
      assert.ok(
        !accountantUi.toLowerCase().includes(word),
        `AccountantDashboard.jsx contains banned Hinglish word: ${word}`
      );
      assert.ok(
        !receptionistUi.toLowerCase().includes(word),
        `ReceptionistDashboard.jsx contains banned Hinglish word: ${word}`
      );
    }
    console.log('PASS: Test 7 - UI Premium + English Only');
  } finally {
    await FeePayment.deleteMany({ _id: { $in: createdIds.feePayments } }).catch(() => {});
    await FeeStructure.deleteMany({ _id: { $in: createdIds.feeStructures } }).catch(() => {});
    await Enquiry.deleteMany({ _id: { $in: createdIds.enquiries } }).catch(() => {});
    await Exam.deleteMany({ _id: { $in: createdIds.exams } }).catch(() => {});
    await Student.deleteMany({ _id: { $in: createdIds.students } }).catch(() => {});
    await User.deleteMany({ _id: { $in: createdIds.users } }).catch(() => {});
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
}

runGoldenTests()
  .then(() => {
    console.log('ALL 7 GOLDEN TESTS PASSED (STORY-707)');
    process.exit(0);
  })
  .catch((err) => {
    console.error('GOLDEN TEST FAILED:', err);
    process.exit(1);
  });

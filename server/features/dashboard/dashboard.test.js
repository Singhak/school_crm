const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const app = require('../../index');
const { Student } = require('../student/student-model');
const { FeeStructure } = require('../fees/fee-structure-model');
const { FeePayment } = require('../fees/fee-payment-model');
const { Attendance } = require('../attendance/attendance-model');
const { Teacher } = require('../teachers/teacher-model');
const { TeacherAttendance } = require('../teachers/teacher-attendance-model');
const { Exam } = require('../exams/exam-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-601-${Date.now()}`;
const authToken = jwt.sign(
  { id: 'test-principal-601', role: 'principal', name: 'Test Principal 601' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

let server;
let baseUrl;
const created = {
  studentIds: [],
  feeStructureIds: [],
  feePaymentIds: [],
  attendanceIds: [],
  teacherIds: [],
  teacherAttendanceIds: [],
  examIds: [],
};

async function apiGet(endpoint) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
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
  if (created.attendanceIds.length) {
    await Attendance.deleteMany({ _id: { $in: created.attendanceIds } });
  }
  if (created.teacherAttendanceIds.length) {
    await TeacherAttendance.deleteMany({ _id: { $in: created.teacherAttendanceIds } });
  }
  if (created.feePaymentIds.length) {
    await FeePayment.deleteMany({ _id: { $in: created.feePaymentIds } });
  }
  if (created.feeStructureIds.length) {
    await FeeStructure.deleteMany({ _id: { $in: created.feeStructureIds } });
  }
  if (created.studentIds.length) {
    await Student.deleteMany({ _id: { $in: created.studentIds } });
  }
  if (created.teacherIds.length) {
    await Teacher.deleteMany({ _id: { $in: created.teacherIds } });
  }
  if (created.examIds.length) {
    await Exam.deleteMany({ _id: { $in: created.examIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Dashboard API: summary reflects DB changes dynamically (not hardcoded)', async () => {
  const beforeRes = await apiGet('/api/dashboard/summary');
  assert.equal(beforeRes.status, 200);
  assert.equal(beforeRes.json.success, true);
  const initialTotalStudents = beforeRes.json.data.totalStudents;
  const initialTotalTeachers = beforeRes.json.data.totalTeachers;

  const fs = await FeeStructure.create({
    className: `Class-601-${TEST_TAG}`,
    academicYear: '2026-27',
    feeItems: [{ name: 'Tuition', amount: 10000 }],
    totalAmount: 10000,
    isActive: true,
  });
  created.feeStructureIds.push(fs._id);

  const student1 = await Student.create({
    admission_no: `ADM-${TEST_TAG}-1`,
    enquiryId: new mongoose.Types.ObjectId(),
    student_name: `Aarav ${TEST_TAG}`,
    mobile: '9876543210',
    parent_name: 'Ramesh',
    class_name: `Class-601-${TEST_TAG}`,
    section: 'A',
    status: 'active',
  });
  created.studentIds.push(student1._id);

  const teacher1 = await Teacher.create({
    name: `Sharma Sir ${TEST_TAG}`,
    mobile: String(9000000000 + Math.floor(Math.random() * 99999999)),
    subjects: ['Math'],
    status: 'Active',
  });
  created.teacherIds.push(teacher1._id);

  const today = new Date();
  today.setHours(10, 0, 0, 0);

  const att = await Attendance.create({
    studentId: student1._id,
    className: `Class-601-${TEST_TAG}`,
    date: today,
    status: 'Present',
    markedBy: 'Admin',
  });
  created.attendanceIds.push(att._id);

  const tAtt = await TeacherAttendance.create({
    teacherId: teacher1._id,
    date: today,
    status: 'Present',
    markedBy: 'Admin',
  });
  created.teacherAttendanceIds.push(tAtt._id);

  const payment = await FeePayment.create({
    studentId: student1._id,
    feeStructureId: fs._id,
    type: 'payment',
    amountPaid: 4000,
    paymentMode: 'Cash',
    receiptNo: `REC-${TEST_TAG}-1`,
    paymentDate: today,
  });
  created.feePaymentIds.push(payment._id);

  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 5);
  const exam = await Exam.create({
    name: `Unit Test ${TEST_TAG}`,
    className: `Class-601-${TEST_TAG}`,
    academicYear: '2026-27',
    examDate: futureDate,
    subjects: [{ subject: 'Math', totalMarks: 100 }],
    status: 'Draft',
  });
  created.examIds.push(exam._id);

  const afterRes = await apiGet('/api/dashboard/summary');
  assert.equal(afterRes.status, 200);
  assert.equal(afterRes.json.data.totalStudents, initialTotalStudents + 1);
  assert.equal(afterRes.json.data.totalTeachers, initialTotalTeachers + 1);
  assert.ok(afterRes.json.data.presentToday >= 1);
  assert.ok(afterRes.json.data.presentTeachers >= 1);
  assert.ok(afterRes.json.data.feesCollectedToday >= 4000);
  assert.ok(afterRes.json.data.pendingFees >= 6000);
  assert.equal(afterRes.json.data.hasActivityData, true);
});

test('Dashboard API: recent lists return max 5 entries and include created data', async () => {
  const res = await apiGet('/api/dashboard/recent?limit=5');
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);

  const { recentAdmissions, recentFeePayments, recentAbsent, upcomingExams } = res.json.data;
  assert.ok(Array.isArray(recentAdmissions) && recentAdmissions.length <= 5);
  assert.ok(Array.isArray(recentFeePayments) && recentFeePayments.length <= 5);
  assert.ok(Array.isArray(recentAbsent) && recentAbsent.length <= 5);
  assert.ok(Array.isArray(upcomingExams) && upcomingExams.length <= 5);
  assert.ok(recentAdmissions.some((s) => s.studentName.includes(TEST_TAG)));
  assert.ok(recentFeePayments.some((p) => p.receiptNo === `REC-${TEST_TAG}-1`));
  assert.ok(upcomingExams.some((e) => e.name.includes(TEST_TAG)));
});

test('Dashboard API: charts return 7 days of feesChart and attendanceChart', async () => {
  const res = await apiGet('/api/dashboard/charts?days=7');
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);
  assert.equal(res.json.data.days, 7);
  assert.equal(res.json.data.feesChart.length, 7);
  assert.equal(res.json.data.attendanceChart.length, 7);

  const todayFees = res.json.data.feesChart[6].amount;
  assert.ok(todayFees >= 4000);
});

test('Dashboard API: empty date returns hasActivityData=false and invalid date returns 400', async () => {
  const emptyRes = await apiGet('/api/dashboard/summary?date=2015-01-01');
  assert.equal(emptyRes.status, 200);
  assert.equal(emptyRes.json.data.hasActivityData, false);
  assert.equal(emptyRes.json.data.feesCollectedToday, 0);
  assert.equal(emptyRes.json.data.presentToday, 0);

  const badRes = await apiGet('/api/dashboard/summary?date=not-a-date');
  assert.equal(badRes.status, 400);
  assert.equal(badRes.json.success, false);
});

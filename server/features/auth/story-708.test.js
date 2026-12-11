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
const { Teacher } = require('../teachers/teacher-model');
const { TeacherLeave } = require('../teachers/teacher-leave-model');
const { FeePayment } = require('../fees/fee-payment-model');
const { FeeStructure } = require('../fees/fee-structure-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function signToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      name: user.name,
      email: user.email || '',
      mobile: user.mobile || '',
      role: user.role,
      extraRoles: Array.isArray(user.extraRoles) ? user.extraRoles : [],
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
    teachers: [],
    leaves: [],
    payments: [],
    feeStructures: [],
  };

  try {
    const ts = Date.now().toString().slice(-6);
    const ownerUser = await User.create({
      name: 'Ramesh',
      mobile: `9101${ts}`,
      role: 'Owner',
      extraRoles: [],
      isActive: true,
    });
    const principalUser = await User.create({
      name: 'Suresh',
      mobile: `9201${ts}`,
      role: 'Principal',
      extraRoles: [],
      isActive: true,
    });
    const teacherUser = await User.create({
      name: 'Anil',
      mobile: `9301${ts}`,
      role: 'Teacher',
      extraRoles: [],
      isActive: true,
    });
    createdIds.users.push(ownerUser._id, principalUser._id, teacherUser._id);

    const testStudent = await Student.create({
      enquiryId: new mongoose.Types.ObjectId(),
      student_name: `MultiRole Student ${ts}`,
      parent_name: 'Parent Test',
      mobile: `9401${ts}`,
      class_name: `5th-${ts}`,
      section: 'A',
      admission_no: `ADM708-${ts}`,
      status: 'active',
    });
    createdIds.students.push(testStudent._id);

    const testStructure = await FeeStructure.create({
      className: `5th-${ts}`,
      academicYear: '2026-27',
      feeItems: [{ name: 'Tuition Fee', amount: 5000 }],
      totalAmount: 5000,
    });
    createdIds.feeStructures.push(testStructure._id);

    const testTeacher = await Teacher.create({
      name: 'Anil',
      mobile: `9301${ts}`,
      subject: 'Math',
      status: 'Active',
    });
    createdIds.teachers.push(testTeacher._id);

    const testLeave = await TeacherLeave.create({
      teacherId: testTeacher._id,
      fromDate: new Date('2026-12-20'),
      toDate: new Date('2026-12-21'),
      reason: 'Medical checkup',
      status: 'Pending',
      appliedBy: 'Anil',
    });
    createdIds.leaves.push(testLeave._id);

    const ownerToken = signToken(ownerUser);
    const principalToken = signToken(principalUser);
    const teacherToken = signToken(teacherUser);

    // Test 1 - Owner Can Give Extra Role
    const assignRes = await request(
      server,
      'POST',
      `/api/users/${principalUser._id}/extra-roles`,
      ownerToken,
      { extraRoles: ['Accountant'] }
    );
    assert.strictEqual(assignRes.status, 200);
    assert.strictEqual(assignRes.json.success, true);
    assert.strictEqual(assignRes.json.data.user.role, 'Principal');
    assert.deepStrictEqual(assignRes.json.data.user.extraRoles, ['Accountant']);

    const meRes = await request(server, 'GET', '/api/auth/me', principalToken);
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.json.data.role, 'Principal');
    assert.deepStrictEqual(meRes.json.data.extraRoles, ['Accountant']);
    assert.strictEqual(meRes.json.data.user.role, 'Principal');
    assert.deepStrictEqual(meRes.json.data.user.extraRoles, ['Accountant']);
    console.log('PASS: Test 1 - Owner Can Give Extra Role');

    // Test 2 - Principal + Accountant Can Do Both Works (with same 1 login token!)
    const principalSummaryRes = await request(
      server,
      'GET',
      '/api/principal/summary',
      principalToken
    );
    assert.strictEqual(principalSummaryRes.status, 200);
    assert.strictEqual(principalSummaryRes.json.success, true);

    const approveLeaveRes = await request(
      server,
      'PUT',
      `/api/teachers/leave/${testLeave._id}/approve`,
      principalToken,
      {}
    );
    assert.strictEqual(approveLeaveRes.status, 200);
    assert.strictEqual(approveLeaveRes.json.success, true);

    const collectFeeRes = await request(server, 'POST', '/api/fees/collect', principalToken, {
      studentId: String(testStudent._id),
      amountPaid: 2500,
      paymentMode: 'Cash',
      feeMonth: 'December 2026',
    });
    assert.strictEqual(collectFeeRes.status, 201);
    assert.strictEqual(collectFeeRes.json.success, true);
    if (collectFeeRes.json.data && collectFeeRes.json.data.payment) {
      createdIds.payments.push(collectFeeRes.json.data.payment._id);
    } else if (collectFeeRes.json.data && collectFeeRes.json.data._id) {
      createdIds.payments.push(collectFeeRes.json.data._id);
    }
    console.log('PASS: Test 2 - Principal + Accountant Can Do Both Works');

    // Test 3 - Extra Role Remove Works, Data Not Deleted
    const removeRes = await request(
      server,
      'DELETE',
      `/api/users/${principalUser._id}/extra-roles/Accountant`,
      ownerToken
    );
    assert.strictEqual(removeRes.status, 200);
    assert.strictEqual(removeRes.json.data.user.role, 'Principal');
    assert.deepStrictEqual(removeRes.json.data.user.extraRoles, []);

    const blockedFeeRes = await request(server, 'POST', '/api/fees/collect', principalToken, {
      studentId: String(testStudent._id),
      amountPaid: 1000,
      paymentMode: 'Cash',
      feeMonth: 'December 2026',
    });
    assert.strictEqual(blockedFeeRes.status, 403);

    const stillPrincipalRes = await request(
      server,
      'GET',
      '/api/principal/summary',
      principalToken
    );
    assert.strictEqual(stillPrincipalRes.status, 200);

    const savedPaymentCount = await FeePayment.countDocuments({
      studentId: testStudent._id,
      amountPaid: 2500,
    });
    assert.ok(savedPaymentCount >= 1, 'Previous fee payment data must not be deleted');
    console.log('PASS: Test 3 - Extra Role Remove Works, Data Not Deleted');

    // Test 4 - Teacher Cannot Give Himself Extra Role
    const teacherSelfAssignRes = await request(
      server,
      'POST',
      `/api/users/${teacherUser._id}/extra-roles`,
      teacherToken,
      { extraRoles: ['Accountant'] }
    );
    assert.strictEqual(teacherSelfAssignRes.status, 403);
    const refreshedTeacher = await User.findById(teacherUser._id).lean();
    assert.deepStrictEqual(refreshedTeacher.extraRoles, []);
    console.log('PASS: Test 4 - Teacher Cannot Give Himself Extra Role');

    // Test 5 - 1 Login Only, No 2 Logins
    await request(server, 'POST', `/api/users/${principalUser._id}/extra-roles`, ownerToken, {
      extraRoles: ['Accountant'],
    });
    const userCountForMobile = await User.countDocuments({ mobile: principalUser.mobile });
    assert.strictEqual(userCountForMobile, 1);
    const singleLoginMe = await request(server, 'GET', '/api/auth/me', principalToken);
    assert.strictEqual(singleLoginMe.status, 200);
    assert.strictEqual(singleLoginMe.json.data.role, 'Principal');
    assert.deepStrictEqual(singleLoginMe.json.data.extraRoles, ['Accountant']);
    console.log('PASS: Test 5 - 1 Login Only, No 2 Logins');

    // Test 6 - UI Premium + English Only
    const sidebarPath = path.resolve(__dirname, '../../../client/src/components/Sidebar.jsx');
    const userDetailPath = path.resolve(__dirname, '../../../client/src/pages/UserDetail.jsx');
    const messagesPath = path.resolve(__dirname, '../../../client/src/constants/messages.js');
    const sidebarSrc = fs.readFileSync(sidebarPath, 'utf8');
    const userDetailSrc = fs.readFileSync(userDetailPath, 'utf8');
    const messagesSrc = fs.readFileSync(messagesPath, 'utf8');

    assert.ok(sidebarSrc.includes('getNavGroupsForRole(userRole, extraRoles = [])'));
    assert.ok(userDetailSrc.includes('MESSAGES.USER_EXTRA_ROLES_LABEL'));
    assert.ok(userDetailSrc.includes('MESSAGES.USER_PRIMARY_ROLE_NOTE'));
    assert.ok(!userDetailSrc.includes('bg-red-600') && !userDetailSrc.includes('bg-red-500'));

    const bannedHinglish = /\b(chahiye|karo|nahi|ho gaya|bhejo|dikhe|mat karo|pls|plz)\b/i;
    assert.ok(!bannedHinglish.test(userDetailSrc), 'UserDetail.jsx must not contain Hinglish');
    assert.ok(!bannedHinglish.test(messagesSrc), 'messages.js must not contain Hinglish');
    console.log('PASS: Test 6 - UI Premium + English Only');

    console.log('ALL 6 GOLDEN TESTS PASSED (STORY-708)');
  } finally {
    if (createdIds.payments.length) {
      await FeePayment.deleteMany({ _id: { $in: createdIds.payments } });
    }
    if (createdIds.leaves.length) {
      await TeacherLeave.deleteMany({ _id: { $in: createdIds.leaves } });
    }
    if (createdIds.teachers.length) {
      await Teacher.deleteMany({ _id: { $in: createdIds.teachers } });
    }
    if (createdIds.feeStructures.length) {
      await FeeStructure.deleteMany({ _id: { $in: createdIds.feeStructures } });
    }
    if (createdIds.students.length) {
      await Student.deleteMany({ _id: { $in: createdIds.students } });
    }
    if (createdIds.users.length) {
      await User.deleteMany({ _id: { $in: createdIds.users } });
    }
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
}

runGoldenTests().catch((err) => {
  console.error('STORY-708 Golden Tests FAILED:', err);
  process.exit(1);
});

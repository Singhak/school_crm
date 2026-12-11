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
const { Attendance } = require('../attendance/attendance-model');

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
    teachers: [],
    leaves: [],
    feeStructures: [],
  };

  try {
    // Seed test users: Owner - Ramesh, Principal - Suresh, Teacher - Anil, Legacy SchoolAdmin
    const ts = Date.now().toString().slice(-6);
    const ownerUser = await User.create({
      name: 'Ramesh',
      mobile: `9100${ts}`,
      role: 'Owner',
      isActive: true,
    });
    const principalUser = await User.create({
      name: 'Suresh',
      mobile: `9200${ts}`,
      role: 'Principal',
      isActive: true,
    });
    const legacyAdminUser = await User.create({
      name: 'Legacy Admin',
      mobile: `9300${ts}`,
      role: 'SchoolAdmin',
      isActive: true,
    });
    createdIds.users.push(ownerUser._id, principalUser._id, legacyAdminUser._id);

    const testStudent = await Student.create({
      admission_no: `ADM-${ts}`,
      enquiryId: new mongoose.Types.ObjectId(),
      student_name: `Test Student ${ts}`,
      parent_name: 'Test Parent',
      mobile: `9400${ts}`,
      class_name: 'Class 5',
      section: 'A',
      status: 'active',
    });
    const testTeacher = await Teacher.create({
      name: 'Anil',
      mobile: `9500${ts}`,
      subject: 'Mathematics',
      status: 'Active',
    });
    const testLeave = await TeacherLeave.create({
      teacherId: testTeacher._id,
      fromDate: new Date(),
      toDate: new Date(Date.now() + 86400000),
      reason: 'Personal leave',
      status: 'Pending',
      appliedBy: 'Anil',
    });
    const testStructure = await FeeStructure.create({
      className: `Class 5-${ts}`,
      academicYear: '2026-27',
      feeItems: [{ name: 'Tuition Fee', amount: 1700 }],
      totalAmount: 1700,
    });
    createdIds.students.push(testStudent._id);
    createdIds.teachers.push(testTeacher._id);
    createdIds.leaves.push(testLeave._id);
    createdIds.feeStructures.push(testStructure._id);

    const ownerToken = signToken(ownerUser);
    const principalToken = signToken(principalUser);
    const legacyToken = signToken(legacyAdminUser);

    // Test 1: Owner Dashboard Opens, Fees Report Shows
    const meOwner = await request(server, 'GET', '/api/auth/me', ownerToken);
    assert.strictEqual(meOwner.status, 200);
    assert.strictEqual(meOwner.json.data.role, 'Owner');

    const ownerSummary = await request(server, 'GET', '/api/owner/summary', ownerToken);
    assert.strictEqual(ownerSummary.status, 200);
    assert.ok('totalFeesCollectedToday' in ownerSummary.json.data.stats);
    assert.ok('pendingFees' in ownerSummary.json.data.stats);
    assert.ok(Array.isArray(ownerSummary.json.data.dailyCollection));

    const feeReport = await request(server, 'GET', '/api/fees/report/summary', ownerToken);
    assert.strictEqual(feeReport.status, 200);
    console.log('Test 1 PASS: Owner Dashboard Opens, Fees Report Shows');

    // Test 2: Owner Cannot Mark Attendance
    const beforeAttCount = await Attendance.countDocuments({ studentId: testStudent._id });
    const markAtt = await request(server, 'POST', '/api/attendance/mark', ownerToken, {
      className: 'Class 5',
      date: new Date().toISOString().slice(0, 10),
      records: [{ studentId: String(testStudent._id), status: 'Present' }],
    });
    assert.strictEqual(markAtt.status, 403);
    const afterAttCount = await Attendance.countDocuments({ studentId: testStudent._id });
    assert.strictEqual(afterAttCount, beforeAttCount);
    console.log('Test 2 PASS: Owner Cannot Mark Attendance (403, no DB entry)');

    // Test 3: Principal Dashboard Opens, Leave Approve Works
    const mePrincipal = await request(server, 'GET', '/api/auth/me', principalToken);
    assert.strictEqual(mePrincipal.status, 200);
    assert.strictEqual(mePrincipal.json.data.role, 'Principal');

    const principalSummary = await request(server, 'GET', '/api/principal/summary', principalToken);
    assert.strictEqual(principalSummary.status, 200);
    assert.ok('presentToday' in principalSummary.json.data.stats);
    assert.ok('pendingLeaves' in principalSummary.json.data.stats);

    const approveLeave = await request(
      server,
      'PUT',
      `/api/teachers/leave/${testLeave._id}/approve`,
      principalToken,
      {}
    );
    assert.strictEqual(approveLeave.status, 200);
    const updatedLeave = await TeacherLeave.findById(testLeave._id).lean();
    assert.strictEqual(updatedLeave.status, 'Approved');
    console.log('Test 3 PASS: Principal Dashboard Opens, Leave Approve Works');

    // Test 4: Principal Cannot Collect Fees
    const beforePayCount = await FeePayment.countDocuments({ studentId: testStudent._id });
    const collectFee = await request(server, 'POST', '/api/fees/collect', principalToken, {
      studentId: String(testStudent._id),
      amountPaid: 500,
      paymentMode: 'Cash',
    });
    assert.strictEqual(collectFee.status, 403);
    const afterPayCount = await FeePayment.countDocuments({ studentId: testStudent._id });
    assert.strictEqual(afterPayCount, beforePayCount);
    console.log('Test 4 PASS: Principal Cannot Collect Fees (403, no receipt)');

    // Test 5: Principal Cannot Edit Fees Structure
    const createStruct = await request(server, 'POST', '/api/fees/structure', principalToken, {
      className: 'Class 6',
      academicYear: '2026-27',
      tuitionFee: 1200,
    });
    assert.strictEqual(createStruct.status, 403);
    const editStruct = await request(
      server,
      'PUT',
      `/api/fees/structure/${testStructure._id}`,
      principalToken,
      { tuitionFee: 1500 }
    );
    assert.strictEqual(editStruct.status, 403);
    console.log('Test 5 PASS: Principal Cannot Edit Fees Structure (403)');

    // Test 6: Old School Admin Migrate Works & SchoolAdmin excluded from creatable roles
    const rolesRes = await request(server, 'GET', '/api/auth/roles', ownerToken);
    assert.strictEqual(rolesRes.status, 200);
    assert.ok(!rolesRes.json.data.roles.includes('SchoolAdmin'));
    assert.ok(rolesRes.json.data.roles.includes('Owner'));
    assert.ok(rolesRes.json.data.roles.includes('Principal'));

    const meLegacy = await request(server, 'GET', '/api/auth/me', legacyToken);
    assert.strictEqual(meLegacy.status, 200);
    assert.strictEqual(meLegacy.json.data.user.needsRoleMigration, true);

    const migrateRes = await request(server, 'POST', '/api/admin/migrate-role', legacyToken, {
      targetRole: 'Owner',
    });
    assert.strictEqual(migrateRes.status, 200);
    assert.strictEqual(migrateRes.json.data.role, 'Owner');
    assert.strictEqual(migrateRes.json.data.redirectTo, '/owner-dashboard');
    const migratedUser = await User.findById(legacyAdminUser._id).lean();
    assert.strictEqual(migratedUser.role, 'Owner');
    assert.strictEqual(migratedUser.name, 'Legacy Admin');
    console.log('Test 6 PASS: Old School Admin Migrate Works (no data deleted)');

    // Test 7: UI Premium + English Only
    const bannedWords = [
      'chahiye',
      'karo',
      'nahi',
      'ho gaya',
      'bhejo',
      'dikhe',
      'mat karo',
      'pls',
      'plz',
    ];
    const uiFiles = [
      path.resolve(__dirname, '../../../client/src/pages/OwnerDashboard.jsx'),
      path.resolve(__dirname, '../../../client/src/pages/PrincipalDashboard.jsx'),
      path.resolve(__dirname, '../../../client/src/components/RoleMigrationModal.jsx'),
    ];
    for (const filePath of uiFiles) {
      const content = fs.readFileSync(filePath, 'utf8').toLowerCase();
      for (const word of bannedWords) {
        assert.ok(!content.includes(word), `Banned Hinglish word "${word}" found in ${filePath}`);
      }
    }
    assert.strictEqual(
      fs.existsSync(path.resolve(__dirname, '../../../client/public')),
      false,
      'client/public/ must not exist'
    );
    console.log('Test 7 PASS: UI Premium + English Only');
  } finally {
    await TeacherLeave.deleteMany({ _id: { $in: createdIds.leaves } });
    await Teacher.deleteMany({ _id: { $in: createdIds.teachers } });
    await Student.deleteMany({ _id: { $in: createdIds.students } });
    await FeeStructure.deleteMany({ _id: { $in: createdIds.feeStructures } });
    await User.deleteMany({ _id: { $in: createdIds.users } });
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
}

runGoldenTests()
  .then(() => {
    console.log('ALL 7 GOLDEN TESTS PASSED');
    process.exit(0);
  })
  .catch((err) => {
    console.error('GOLDEN TEST FAILED:', err);
    process.exit(1);
  });

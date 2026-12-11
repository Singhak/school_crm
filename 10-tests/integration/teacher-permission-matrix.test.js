const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createNotificationRouter } = require('../../server/features/auth/notification-routes');
const { createStudentRouter } = require('../../server/features/student/student-routes');
const { createFeeStructureRouter } = require('../../server/features/fees/fee-structure-routes');
const { createAttendanceRouter } = require('../../server/features/attendance/attendance-routes');
const { createExamRouter } = require('../../server/features/exams/exam-routes');
const { createNoticeController } = require('../../server/features/dashboard/notice-controller');
const { createHomeworkController } = require('../../server/features/dashboard/homework-controller');
const { optionalAuth } = require('../../server/middlewares/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function createQueryChain(items) {
  const chain = {
    _items: items,
    select() {
      return chain;
    },
    lean() {
      return Promise.resolve(chain._items);
    },
    sort() {
      return Promise.resolve(chain._items);
    },
    then(resolve, reject) {
      return Promise.resolve(chain._items).then(resolve, reject);
    },
  };
  return chain;
}

async function requestJson(baseUrl, urlPath, { method = 'GET', token = null, body = null } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Teacher Permission Matrix + Scope Fix - Section 6 Tests 1 to 7', async (t) => {
  const teacherId = '507f1f77bcf86cd799439011';
  const student5AId = '507f1f77bcf86cd799439021';
  const student6BId = '507f1f77bcf86cd799439022';
  const exam6BId = '507f1f77bcf86cd799439031';

  const notificationsStore = [];
  const noticesStore = [];
  const homeworkStore = [];
  const attendanceStore = [];
  const marksStore = [];

  const assignmentsStore = [
    {
      _id: '507f1f77bcf86cd799439041',
      teacherId,
      className: 'Class 5-A',
      subject: 'Maths',
      day: 'Monday',
      period: 1,
    },
  ];

  const studentsStore = [
    {
      _id: student5AId,
      student_name: 'Aarav Sharma',
      admission_no: 'ADM-2026-001',
      roll_no: '1',
      class_name: 'Class 5-A',
      section: 'A',
      mobile: '9876543210',
      status: 'active',
    },
    {
      _id: student6BId,
      student_name: 'Vivaan Verma',
      admission_no: 'ADM-2026-002',
      roll_no: '2',
      class_name: 'Class 6-B',
      section: 'B',
      mobile: '9876543211',
      status: 'active',
    },
  ];

  const MockTeacherAssignModel = {
    find(filter = {}) {
      const ids = filter.teacherId && filter.teacherId.$in ? filter.teacherId.$in.map(String) : [];
      const matched = assignmentsStore.filter((a) => ids.includes(String(a.teacherId)));
      return createQueryChain(matched);
    },
  };

  const MockTeacherModel = {
    findOne() {
      return createQueryChain(null);
    },
  };

  const MockStudentModel = {
    find(filter = {}) {
      let matched = [...studentsStore];
      if (filter._id && filter._id.$in) {
        const ids = filter._id.$in.map(String);
        matched = matched.filter((s) => ids.includes(String(s._id)));
      }
      if (filter.class_name) {
        matched = matched.filter((s) => s.class_name === filter.class_name);
      }
      return createQueryChain(matched);
    },
    findById(id) {
      return Promise.resolve(studentsStore.find((s) => String(s._id) === String(id)) || null);
    },
  };

  const MockNotificationModel = {
    findOne() {
      return createQueryChain(null);
    },
    async create(doc) {
      const created = { _id: `notif-${notificationsStore.length + 1}`, ...doc };
      notificationsStore.push(created);
      return created;
    },
  };

  const MockNoticeModel = {
    async create(doc) {
      const created = { _id: `notice-${noticesStore.length + 1}`, ...doc };
      noticesStore.push(created);
      return created;
    },
  };

  const MockHomeworkModel = {
    async create(doc) {
      const created = { _id: `hw-${homeworkStore.length + 1}`, ...doc };
      homeworkStore.push(created);
      return created;
    },
  };

  const MockAttendanceModel = {
    async findOne() {
      return null;
    },
    async insertMany(docs) {
      attendanceStore.push(...docs);
      return docs;
    },
  };

  const MockExamModel = {
    async findById(id) {
      if (String(id) === exam6BId) {
        return {
          _id: exam6BId,
          name: 'Unit Test 1',
          className: 'Class 6-B',
          status: 'Draft',
          subjects: [{ name: 'Maths', maxMarks: 100 }],
        };
      }
      return null;
    },
  };

  const MockMarksModel = {
    async findOne() {
      return null;
    },
    async insertMany(docs) {
      marksStore.push(...docs);
      return docs;
    },
  };

  const app = express();
  app.use(express.json());
  app.use(
    '/api/notifications',
    createNotificationRouter({
      NotificationModel: MockNotificationModel,
      StudentModel: MockStudentModel,
      TeacherAssignModel: MockTeacherAssignModel,
      TeacherModel: MockTeacherModel,
    })
  );
  app.use(
    '/api/students',
    createStudentRouter({
      StudentModel: MockStudentModel,
      AdmissionModel: null,
      TeacherAssignModel: MockTeacherAssignModel,
      TeacherModel: MockTeacherModel,
    })
  );
  app.use('/api/fees/structure', createFeeStructureRouter({}));
  app.use(
    '/api/attendance',
    createAttendanceRouter({
      AttendanceModel: MockAttendanceModel,
      StudentModel: MockStudentModel,
      TeacherAssignModel: MockTeacherAssignModel,
      TeacherModel: MockTeacherModel,
    })
  );
  app.use(
    '/api/exams',
    createExamRouter({
      ExamModel: MockExamModel,
      MarksModel: MockMarksModel,
      StudentModel: MockStudentModel,
      TeacherAssignModel: MockTeacherAssignModel,
      TeacherModel: MockTeacherModel,
    })
  );

  const noticeController = createNoticeController({
    NoticeModel: MockNoticeModel,
    TeacherAssignModel: MockTeacherAssignModel,
    TeacherModel: MockTeacherModel,
  });
  app.post('/api/notices', optionalAuth, noticeController.createNotice);

  const homeworkController = createHomeworkController({
    HomeworkModel: MockHomeworkModel,
    TeacherAssignModel: MockTeacherAssignModel,
    TeacherModel: MockTeacherModel,
  });
  app.post('/api/homework', optionalAuth, homeworkController.createHomework);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  t.after(() => server.close());

  const teacherToken = jwt.sign(
    { id: teacherId, role: 'Teacher', name: 'Ramesh' },
    JWT_SECRET
  );
  const adminToken = jwt.sign(
    { id: '507f1f77bcf86cd799439099', role: 'SchoolAdmin', name: 'Principal' },
    JWT_SECRET
  );

  await t.test('Test 1: Teacher can send notification to assigned class (Class 5-A)', async () => {
    const res = await requestJson(baseUrl, '/api/notifications/send', {
      method: 'POST',
      token: teacherToken,
      body: {
        className: 'Class 5-A',
        studentIds: [student5AId],
        type: 'General',
        title: 'Class 5-A Update',
        message: 'Bring geometry box tomorrow.',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.success, true);
    assert.equal(notificationsStore.length, 1);
  });

  await t.test('Test 2: Teacher cannot send notification to other class (Class 6-B) -> 403 & no DB entry', async () => {
    const beforeCount = notificationsStore.length;
    const res = await requestJson(baseUrl, '/api/notifications/send', {
      method: 'POST',
      token: teacherToken,
      body: {
        className: 'Class 6-B',
        type: 'General',
        title: 'Unauthorized',
        message: 'Should be blocked.',
      },
    });
    assert.equal(res.status, 403);
    assert.equal(res.data.success, false);
    assert.equal(res.data.message, 'You can only send notification to your assigned classes.');
    assert.equal(notificationsStore.length, beforeCount);
  });

  await t.test('Test 3: Teacher cannot view other class students (6-B -> 403) and sees only Name+Roll No for 5-A', async () => {
    const blockedRes = await requestJson(baseUrl, '/api/students?class=Class%206-B', {
      token: teacherToken,
    });
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedRes.data.message, 'You can only view your assigned classes.');

    const allowedRes = await requestJson(baseUrl, '/api/students?class=Class%205-A', {
      token: teacherToken,
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.data.data.length, 1);
    assert.equal(allowedRes.data.data[0].student_name, 'Aarav Sharma');
    assert.equal(allowedRes.data.data[0].roll_no, '1');
    assert.equal(allowedRes.data.data[0].mobile, undefined);
  });

  await t.test('Test 4: Teacher is blocked from Fees API (403) and frontend /fees guard exists', async () => {
    const feeRes = await requestJson(baseUrl, '/api/fees/structure', {
      token: teacherToken,
    });
    assert.equal(feeRes.status, 403);

    const appSource = fs.readFileSync(
      path.resolve(__dirname, '../../client/src/App.jsx'),
      'utf8'
    );
    assert.ok(appSource.includes("pathname === '/fees'"));
    assert.ok(appSource.includes('/teacher-dashboard'));
    assert.ok(appSource.includes('TEACHER_ACCESS_DENIED'));
  });

  await t.test('Test 5: Teacher blocked from Homework, Notice, Attendance, and Marks for other class (6-B)', async () => {
    const futureDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

    const hwRes = await requestJson(baseUrl, '/api/homework', {
      method: 'POST',
      token: teacherToken,
      body: {
        title: 'Chapter 2',
        description: 'Solve Q1-Q5',
        className: 'Class 6-B',
        subject: 'Maths',
        dueDate: futureDate,
      },
    });
    assert.equal(hwRes.status, 403);
    assert.equal(homeworkStore.length, 0);

    const noticeRes = await requestJson(baseUrl, '/api/notices', {
      method: 'POST',
      token: teacherToken,
      body: {
        title: 'Test Notice',
        message: 'Not allowed for 6-B',
        className: 'Class 6-B',
      },
    });
    assert.equal(noticeRes.status, 403);
    assert.equal(noticesStore.length, 0);

    const todayStr = new Date().toISOString().slice(0, 10);
    const attRes = await requestJson(baseUrl, '/api/attendance/mark', {
      method: 'POST',
      token: teacherToken,
      body: {
        className: 'Class 6-B',
        date: todayStr,
        records: [{ studentId: student6BId, status: 'Present' }],
      },
    });
    assert.equal(attRes.status, 403);
    assert.equal(attendanceStore.length, 0);

    const marksRes = await requestJson(baseUrl, `/api/exams/${exam6BId}/marks`, {
      method: 'POST',
      token: teacherToken,
      body: {
        entries: [{ studentId: student6BId, subject: 'Maths', marksObtained: 85 }],
      },
    });
    assert.equal(marksRes.status, 403);
    assert.equal(marksStore.length, 0);
  });

  await t.test('Test 6: Admin can send notification to any class (Class 6-B)', async () => {
    const res = await requestJson(baseUrl, '/api/notifications/send', {
      method: 'POST',
      token: adminToken,
      body: {
        className: 'Class 6-B',
        studentIds: [student6BId],
        type: 'General',
        title: 'Principal Notice',
        message: 'Assembly at 8:30 AM.',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.success, true);
  });

  await t.test('Test 7: Teacher Sidebar only allows Teacher View pages and hides Fees/Settings', async () => {
    const sidebarSource = fs.readFileSync(
      path.resolve(__dirname, '../../client/src/components/Sidebar.jsx'),
      'utf8'
    );
    const match = sidebarSource.match(/teacher:\s*new Set\(\[([\s\S]*?)\]\)/);
    assert.ok(match, 'ROLE_ALLOWED_TABS.teacher should exist in Sidebar.jsx');
    const allowedTabsBlock = match[1];
    for (const expected of [
      "'dashboard'",
      "'my-classes'",
      "'timetable'",
      "'attendance'",
      "'homework'",
      "'marks-entry'",
      "'notices'",
      "'teacher-profile'",
    ]) {
      assert.ok(allowedTabsBlock.includes(expected), `Expected ${expected} in teacher tabs`);
    }
    assert.ok(!allowedTabsBlock.includes("'fees'"));
    assert.ok(!allowedTabsBlock.includes("'settings'"));
  });
});

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createAttendanceRouter } = require('../../server/features/attendance/attendance-routes');
const {
  formatDateYMD,
  getTodayDateOnly,
} = require('../../server/features/attendance/attendance-validator');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, val]) => {
    if (val && typeof val === 'object' && Array.isArray(val.$in)) {
      return val.$in.map(String).includes(String(item[key]));
    }
    if (val instanceof Date && item[key] instanceof Date) {
      return item[key].getTime() === val.getTime();
    }
    return String(item[key]) === String(val);
  });
}

function createInMemoryStudentModel(students) {
  return {
    async distinct(field, filter = {}) {
      const matched = students.filter((s) => matchesFilter(s, filter));
      return [...new Set(matched.map((s) => s[field]).filter(Boolean))];
    },
    find(filter = {}) {
      const matched = students.filter((s) => matchesFilter(s, filter));
      return {
        async sort() {
          return matched.slice();
        },
      };
    },
  };
}

function createInMemoryAttendanceModel(store) {
  return {
    async findOne(filter = {}) {
      return store.find((item) => matchesFilter(item, filter)) || null;
    },
    async find(filter = {}) {
      return store.filter((item) => matchesFilter(item, filter));
    },
    async insertMany(docs) {
      const inserted = docs.map((doc, idx) => ({
        _id: `att-${store.length + idx + 1}`,
        ...doc,
      }));
      store.push(...inserted);
      return inserted;
    },
  };
}

function createTestServer(students, attendanceStore) {
  const app = express();
  app.use(express.json());
  app.use(
    '/api/attendance',
    createAttendanceRouter({
      AttendanceModel: createInMemoryAttendanceModel(attendanceStore),
      StudentModel: createInMemoryStudentModel(students),
    })
  );
  return app;
}

async function requestJson(baseUrl, path, { method = 'GET', token = '', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('STORY-301 Attendance API - Golden Tests 1 to 5', async (t) => {
  const students = [
    {
      _id: 'stu-a',
      student_name: 'Student A',
      admission_no: 'ADM-2026-001',
      class_name: 'Class 1',
      section: 'A',
      roll_no: '1',
      status: 'active',
    },
    {
      _id: 'stu-b',
      student_name: 'Student B',
      admission_no: 'ADM-2026-002',
      class_name: 'Class 1',
      section: 'A',
      roll_no: '2',
      status: 'active',
    },
    {
      _id: 'stu-c',
      student_name: 'Student C',
      admission_no: 'ADM-2026-003',
      class_name: 'Class 1',
      section: 'A',
      roll_no: '3',
      status: 'active',
    },
  ];
  const attendanceStore = [];
  const app = createTestServer(students, attendanceStore);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  t.after(() => server.close());

  const teacherToken = jwt.sign({ id: 'u1', role: 'teacher', name: 'Teacher 1' }, JWT_SECRET);
  const todayStr = formatDateYMD(getTodayDateOnly());
  const tomorrowStr = formatDateYMD(new Date(getTodayDateOnly().getTime() + 86400000));

  await t.test('rejects unauthenticated request with 401', async () => {
    const res = await requestJson(baseUrl, `/api/attendance?class=Class%201&date=${todayStr}`);
    assert.equal(res.status, 401);
  });

  await t.test('Golden Test 4: GET /api/attendance defaults all students to Present', async () => {
    const res = await requestJson(
      baseUrl,
      `/api/attendance?class=Class%201&date=${todayStr}`,
      { token: teacherToken }
    );
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.records.length, 3);
    assert.ok(res.data.data.records.every((r) => r.status === 'Present'));
  });

  await t.test('Golden Test 5: Empty class returns empty records array', async () => {
    const res = await requestJson(
      baseUrl,
      `/api/attendance?class=Class%209&date=${todayStr}`,
      { token: teacherToken }
    );
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.records.length, 0);
  });

  await t.test('Golden Test 3: Future date blocked with exact error message', async () => {
    const res = await requestJson(baseUrl, '/api/attendance/mark', {
      method: 'POST',
      token: teacherToken,
      body: {
        className: 'Class 1',
        date: tomorrowStr,
        records: [
          { studentId: 'stu-a', status: 'Present' },
          { studentId: 'stu-b', status: 'Absent' },
          { studentId: 'stu-c', status: 'Late' },
        ],
      },
    });
    assert.equal(res.status, 400);
    assert.equal(res.data.success, false);
    assert.equal(res.data.message, 'Attendance cannot be marked for a future date.');
  });

  await t.test('Golden Test 1: Mark Attendance saves all 3 entries', async () => {
    const res = await requestJson(baseUrl, '/api/attendance/mark', {
      method: 'POST',
      token: teacherToken,
      body: {
        className: 'Class 1',
        date: todayStr,
        records: [
          { studentId: 'stu-a', status: 'Present' },
          { studentId: 'stu-b', status: 'Absent' },
          { studentId: 'stu-c', status: 'Late' },
        ],
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.success, true);
    assert.equal(res.data.message, 'Attendance saved successfully.');
    assert.equal(res.data.data.count, 3);
    assert.equal(attendanceStore.length, 3);
  });

  await t.test('Golden Test 2: Duplicate attendance for same class + same date blocked', async () => {
    const res = await requestJson(baseUrl, '/api/attendance/mark', {
      method: 'POST',
      token: teacherToken,
      body: {
        className: 'Class 1',
        date: todayStr,
        records: [
          { studentId: 'stu-a', status: 'Present' },
          { studentId: 'stu-b', status: 'Present' },
          { studentId: 'stu-c', status: 'Present' },
        ],
      },
    });
    assert.equal(res.status, 409);
    assert.equal(res.data.success, false);
    assert.equal(res.data.message, 'Attendance for this class has already been marked today.');
    assert.equal(attendanceStore.length, 3);
  });
});

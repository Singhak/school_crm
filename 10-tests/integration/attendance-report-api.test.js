const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createAttendanceRouter } = require('../../server/features/attendance/attendance-routes');
const { getTodayDateOnly } = require('../../server/features/attendance/attendance-validator');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, val]) => {
    if (val && typeof val === 'object' && !(val instanceof Date)) {
      if (Array.isArray(val.$in)) {
        return val.$in.map(String).includes(String(item[key]));
      }
      if (val.$gte || val.$lte) {
        const itemTime =
          item[key] instanceof Date ? item[key].getTime() : new Date(item[key]).getTime();
        if (val.$gte && itemTime < val.$gte.getTime()) return false;
        if (val.$lte && itemTime > val.$lte.getTime()) return false;
        return true;
      }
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

async function requestJson(baseUrl, path, { method = 'GET', token = '' } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
  });
  const data = await res.json();
  return { status: res.status, data };
}

function buildSeedData() {
  const students = [
    {
      _id: 'stu-a',
      student_name: 'Student A',
      admission_no: 'ADM-001',
      roll_no: '1',
      class_name: '1',
      section: 'A',
      status: 'active',
    },
    {
      _id: 'stu-b',
      student_name: 'Student B',
      admission_no: 'ADM-002',
      roll_no: '2',
      class_name: '1',
      section: 'A',
      status: 'active',
    },
    {
      _id: 'stu-c',
      student_name: 'Student C',
      admission_no: 'ADM-003',
      roll_no: '1',
      class_name: '2',
      section: 'A',
      status: 'active',
    },
  ];

  const attendance = [];
  // Month 2026-12: Student A has 20 days (18 Present, 2 Absent = 90%)
  for (let d = 1; d <= 20; d += 1) {
    attendance.push({
      _id: `a-${d}`,
      studentId: 'stu-a',
      className: '1',
      date: new Date(Date.UTC(2026, 11, d)),
      status: d <= 18 ? 'Present' : 'Absent',
    });
  }
  // Month 2026-12: Student B has 20 days (10 Present, 10 Absent = 50%)
  for (let d = 1; d <= 20; d += 1) {
    attendance.push({
      _id: `b-${d}`,
      studentId: 'stu-b',
      className: '1',
      date: new Date(Date.UTC(2026, 11, d)),
      status: d <= 10 ? 'Present' : 'Absent',
    });
  }
  // Today record for summary card check
  const today = getTodayDateOnly();
  const todayExists = attendance.some(
    (item) => item.studentId === 'stu-c' && item.date.getTime() === today.getTime()
  );
  if (!todayExists) {
    attendance.push({
      _id: 'c-today',
      studentId: 'stu-c',
      className: '2',
      date: today,
      status: 'Present',
    });
  }

  return { students, attendance };
}

test('STORY-302 Attendance Report API - Golden Tests 1 to 6', async (t) => {
  const { students, attendance } = buildSeedData();
  const app = createTestServer(students, attendance);
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const token = jwt.sign({ id: 'u1', role: 'principal', name: 'Principal' }, JWT_SECRET);

  t.after(() => new Promise((resolve) => server.close(resolve)));

  await t.test('Golden Test 1: Summary endpoint returns totalStudents, presentToday, absentToday, averagePercentage', async () => {
    const res = await requestJson(baseUrl, '/api/attendance/report/summary?month=2026-12', {
      token,
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.totalStudents, 3);
    assert.equal(typeof res.data.data.presentToday, 'number');
    assert.equal(typeof res.data.data.absentToday, 'number');
    assert.equal(res.data.data.lowAttendanceCount, 1);
  });

  await t.test('Golden Test 2 & 3: Student-wise % = Present/Total*100 and <75% flagged as low attendance', async () => {
    const res = await requestJson(baseUrl, '/api/attendance/report/student-wise?month=2026-12', {
      token,
    });
    assert.equal(res.status, 200);
    const records = res.data.data.records;
    const stuA = records.find((r) => r.student_name === 'Student A');
    const stuB = records.find((r) => r.student_name === 'Student B');

    assert.equal(stuA.totalDays, 20);
    assert.equal(stuA.present, 18);
    assert.equal(stuA.absent, 2);
    assert.equal(stuA.percentage, 90);
    assert.equal(stuA.isLowAttendance, false);

    assert.equal(stuB.totalDays, 20);
    assert.equal(stuB.present, 10);
    assert.equal(stuB.absent, 10);
    assert.equal(stuB.percentage, 50);
    assert.equal(stuB.isLowAttendance, true);
  });

  await t.test('Golden Test 4: Class filter returns only Class 1 students', async () => {
    const res = await requestJson(
      baseUrl,
      '/api/attendance/report/student-wise?class=1&month=2026-12',
      { token }
    );
    assert.equal(res.status, 200);
    assert.equal(res.data.data.records.length, 2);
    assert.ok(res.data.data.records.every((r) => r.class_name === '1'));
  });

  await t.test('Golden Test 5: Empty month returns 0 totalRecords and empty records array', async () => {
    const res = await requestJson(
      baseUrl,
      '/api/attendance/report/student-wise?month=2025-01',
      { token }
    );
    assert.equal(res.status, 200);
    assert.equal(res.data.data.totalRecords, 0);
    assert.deepEqual(res.data.data.records, []);

    const summaryRes = await requestJson(
      baseUrl,
      '/api/attendance/report/summary?month=2025-01',
      { token }
    );
    assert.equal(summaryRes.status, 200);
    assert.equal(summaryRes.data.data.totalRecords, 0);
    assert.equal(summaryRes.data.data.averagePercentage, 0);
  });

  await t.test('Class-wise and Daily endpoints return structured report data', async () => {
    const classRes = await requestJson(baseUrl, '/api/attendance/report/class-wise?month=2026-12', {
      token,
    });
    assert.equal(classRes.status, 200);
    const class1 = classRes.data.data.classes.find((c) => c.className === '1');
    assert.equal(class1.totalStudents, 2);
    assert.equal(class1.averagePercentage, 70);

    const dailyRes = await requestJson(
      baseUrl,
      '/api/attendance/report/daily?date=2026-12-01&class=1',
      { token }
    );
    assert.equal(dailyRes.status, 200);
    assert.equal(dailyRes.data.data.total, 2);
  });
});

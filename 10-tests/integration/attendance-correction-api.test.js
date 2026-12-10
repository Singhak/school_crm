const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createAttendanceRouter } = require('../../server/features/attendance/attendance-routes');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, val]) => {
    if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
      if (Array.isArray(val.$in)) {
        return val.$in.map(String).includes(String(item[key]));
      }
      if (val.$gte instanceof Date || val.$lte instanceof Date) {
        const t = new Date(item[key]).getTime();
        if (val.$gte instanceof Date && t < val.$gte.getTime()) return false;
        if (val.$lte instanceof Date && t > val.$lte.getTime()) return false;
        return true;
      }
      if (val.$ne !== undefined) {
        return String(item[key]) !== String(val.$ne);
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
    async findById(id) {
      return students.find((s) => String(s._id) === String(id)) || null;
    },
    async findOne(filter = {}) {
      return students.find((s) => matchesFilter(s, filter)) || null;
    },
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
    async create(doc) {
      const created = {
        _id: `att-${store.length + 1}`,
        created_at: new Date(),
        ...doc,
      };
      store.push(created);
      return created;
    },
    async insertMany(docs) {
      const inserted = docs.map((doc, idx) => ({
        _id: `att-${store.length + idx + 1}`,
        created_at: new Date(),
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

test('STORY-305 Attendance Correction + Audit API - Golden Tests 1 to 5', async (t) => {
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
  ];
  const attendanceStore = [
    {
      _id: 'att-orig-1',
      studentId: 'stu-a',
      className: 'Class 1',
      date: new Date('2026-12-10T00:00:00.000Z'),
      status: 'Absent',
      type: 'original',
      markedBy: 'Teacher 1',
      markedAt: new Date('2026-12-10T04:00:00.000Z'),
      created_at: new Date('2026-12-10T04:00:00.000Z'),
    },
  ];

  const app = createTestServer(students, attendanceStore);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  t.after(() => server.close());

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const token = jwt.sign({ id: 'admin-1', role: 'admin', name: 'Admin User' }, JWT_SECRET);

  await t.test('Golden Test 3: DELETE /api/attendance is blocked and does not delete record', async () => {
    const res1 = await requestJson(baseUrl, '/api/attendance', { method: 'DELETE', token });
    assert.equal(res1.status, 405);
    assert.equal(res1.data.success, false);

    const res2 = await requestJson(baseUrl, '/api/attendance/att-orig-1', { method: 'DELETE', token });
    assert.equal(res2.status, 405);
    assert.equal(res2.data.success, false);
    assert.equal(attendanceStore.length, 1);
  });

  await t.test('Golden Test 4: Correction without reason is blocked with exact error', async () => {
    const res = await requestJson(baseUrl, '/api/attendance/correction', {
      method: 'POST',
      token,
      body: {
        studentId: 'stu-a',
        date: '2026-12-10',
        attendanceId: 'att-orig-1',
        newStatus: 'Present',
        reason: '   ',
      },
    });
    assert.equal(res.status, 400);
    assert.equal(res.data.success, false);
    assert.equal(res.data.message, 'Reason required for correction');
    assert.equal(attendanceStore.length, 1);
  });

  await t.test('Golden Test 2 (Before): Report shows 0% when Absent', async () => {
    const reportBefore = await requestJson(
      baseUrl,
      '/api/attendance/report/student-wise?studentId=stu-a&month=2026-12',
      { token }
    );
    assert.equal(reportBefore.status, 200);
    assert.equal(reportBefore.data.data.records[0].totalDays, 1);
    assert.equal(reportBefore.data.data.records[0].present, 0);
    assert.equal(reportBefore.data.data.records[0].absent, 1);
    assert.equal(reportBefore.data.data.records[0].percentage, 0);
  });

  await t.test('Golden Test 1 & 5: Correction creates new entry, original never edited/deleted', async () => {
    const res = await requestJson(baseUrl, '/api/attendance/correction', {
      method: 'POST',
      token,
      body: {
        studentId: 'stu-a',
        date: '2026-12-10',
        attendanceId: 'att-orig-1',
        newStatus: 'Present',
        reason: 'Galat mark ho gaya',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.type, 'correction');
    assert.equal(res.data.data.linkedAttendanceId, 'att-orig-1');
    assert.equal(res.data.data.originalStatus, 'Absent');
    assert.equal(res.data.data.newStatus, 'Present');
    assert.equal(res.data.data.reason, 'Galat mark ho gaya');

    // Original entry in store is untouched
    assert.equal(attendanceStore.length, 2);
    assert.equal(attendanceStore[0]._id, 'att-orig-1');
    assert.equal(attendanceStore[0].status, 'Absent');
    assert.equal(attendanceStore[0].type, 'original');

    // Ledger shows BOTH Original and Correction in date order
    const ledgerRes = await requestJson(baseUrl, '/api/attendance/ledger?studentId=stu-a', { token });
    assert.equal(ledgerRes.status, 200);
    assert.equal(ledgerRes.data.data.entries.length, 2);
    assert.equal(ledgerRes.data.data.entries[0].type, 'original');
    assert.equal(ledgerRes.data.data.entries[0].status, 'Absent');
    assert.equal(ledgerRes.data.data.entries[1].type, 'correction');
    assert.equal(ledgerRes.data.data.entries[1].originalStatus, 'Absent');
    assert.equal(ledgerRes.data.data.entries[1].newStatus, 'Present');
    assert.equal(ledgerRes.data.data.entries[1].reason, 'Galat mark ho gaya');
    assert.equal(ledgerRes.data.data.stats.percentage, 100);

    // History endpoint returns correction audit log
    const histRes = await requestJson(
      baseUrl,
      '/api/attendance/correction/history?studentId=stu-a',
      { token }
    );
    assert.equal(histRes.status, 200);
    assert.equal(histRes.data.data.records.length, 1);
    assert.equal(histRes.data.data.records[0].correctedBy, 'Admin User');
  });

  await t.test('Golden Test 2 (After): Report % updates to 100% after Absent -> Present correction', async () => {
    const reportAfter = await requestJson(
      baseUrl,
      '/api/attendance/report/student-wise?studentId=stu-a&month=2026-12',
      { token }
    );
    assert.equal(reportAfter.status, 200);
    assert.equal(reportAfter.data.data.records[0].totalDays, 1);
    assert.equal(reportAfter.data.data.records[0].present, 1);
    assert.equal(reportAfter.data.data.records[0].absent, 0);
    assert.equal(reportAfter.data.data.records[0].percentage, 100);
  });
});

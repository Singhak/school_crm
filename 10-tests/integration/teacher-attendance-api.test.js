const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createTeacherRouter } = require('../../server/features/teachers/teacher-routes');
const {
  formatDateYMD,
  getTodayDateOnly,
} = require('../../server/features/teachers/teacher-attendance-validator');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function createTeacherAttendanceServer() {
  const teachers = [
    { _id: 't1', name: 'Ram', mobile: '9876543210', subjects: ['Maths'], status: 'Active' },
    { _id: 't2', name: 'Shyam', mobile: '9876543211', subjects: ['Hindi'], status: 'Active' },
    { _id: 't3', name: 'Mohan', mobile: '9876543212', subjects: ['Science'], status: 'Inactive' },
  ];
  const attendances = [];

  const TeacherModel = {
    find(filter = {}) {
      const list = teachers.filter((item) =>
        Object.entries(filter).every(([k, v]) => String(item[k]) === String(v))
      );
      return {
        sort() {
          return Promise.resolve(list.slice().sort((a, b) => a.name.localeCompare(b.name)));
        },
      };
    },
  };

  function matchesQuery(item, query = {}) {
    return Object.entries(query).every(([k, v]) => {
      if (v && typeof v === 'object' && Array.isArray(v.$in)) {
        return v.$in.map(String).includes(String(item[k]));
      }
      if (v instanceof Date && item[k] instanceof Date) {
        return v.getTime() === item[k].getTime();
      }
      return String(item[k]) === String(v);
    });
  }

  const TeacherAttendanceModel = {
    async find(query = {}) {
      return attendances.filter((item) => matchesQuery(item, query));
    },
    async findOne(query = {}) {
      return attendances.find((item) => matchesQuery(item, query)) || null;
    },
    async insertMany(docs = []) {
      const saved = docs.map((d, idx) => ({
        _id: `att_${attendances.length + idx + 1}`,
        ...d,
      }));
      attendances.push(...saved);
      return saved;
    },
  };

  const app = express();
  app.use(express.json());
  app.use('/api/teachers', createTeacherRouter({ TeacherModel, TeacherAttendanceModel }));

  return { app, attendances };
}

function makeToken(role = 'admin') {
  return jwt.sign({ id: 'u1', role, name: 'Admin' }, JWT_SECRET);
}

async function requestJson(baseUrl, method, path, body, token) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, body: json };
}

test('Teacher Attendance API - Golden Tests 1 to 5', async () => {
  const { app, attendances } = createTeacherAttendanceServer();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const token = makeToken('admin');
  const todayStr = formatDateYMD(getTodayDateOnly());

  try {
    // Test 2 & 5: Active teachers only, Inactive NOT shown, all Present default
    const getRes = await requestJson(
      baseUrl,
      'GET',
      `/api/teachers/attendance?date=${todayStr}`,
      null,
      token
    );
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.records.length, 2);
    assert.equal(
      getRes.body.data.records.some((r) => r.name === 'Mohan'),
      false
    );
    assert.equal(
      getRes.body.data.records.every((r) => r.status === 'Present'),
      true
    );

    // Test 1: Mark Attendance Saves All
    const markRes = await requestJson(
      baseUrl,
      'POST',
      '/api/teachers/attendance/mark',
      {
        date: todayStr,
        records: [
          { teacherId: 't1', status: 'Present' },
          { teacherId: 't2', status: 'Absent' },
        ],
      },
      token
    );
    assert.equal(markRes.status, 201);
    assert.equal(markRes.body.success, true);
    assert.equal(markRes.body.message, 'Teacher Attendance save ho gayi');
    assert.equal(attendances.length, 2);

    // Test 3: Duplicate Blocked
    const dupRes = await requestJson(
      baseUrl,
      'POST',
      '/api/teachers/attendance/mark',
      {
        date: todayStr,
        records: [
          { teacherId: 't1', status: 'Present' },
          { teacherId: 't2', status: 'Present' },
        ],
      },
      token
    );
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.message, 'Aaj ki Teacher Attendance ho chuki hai');
    assert.equal(attendances.length, 2);

    // Test 4: Future Date Blocked
    const tomorrow = new Date(getTodayDateOnly().getTime() + 24 * 60 * 60 * 1000);
    const futureStr = formatDateYMD(tomorrow);
    const futureRes = await requestJson(
      baseUrl,
      'POST',
      '/api/teachers/attendance/mark',
      {
        date: futureStr,
        records: [{ teacherId: 't1', status: 'Present' }],
      },
      token
    );
    assert.equal(futureRes.status, 400);
    assert.equal(futureRes.body.message, 'Future date par Attendance nahi mark kar sakte');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

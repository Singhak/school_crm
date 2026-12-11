const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createTeacherRouter } = require('../../server/features/teachers/teacher-routes');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function createInMemoryModel(store) {
  return {
    async create(doc) {
      const saved = {
        _id: String(store.length + 1),
        ...doc,
        created_at: new Date(),
        updated_at: new Date(),
      };
      store.push(saved);
      return saved;
    },
    async findById(id) {
      return store.find((item) => String(item._id) === String(id)) || null;
    },
    async findOne(query = {}) {
      return (
        store.find((item) =>
          Object.entries(query).every(([k, v]) => String(item[k]) === String(v))
        ) || null
      );
    },
    async findByIdAndDelete(id) {
      const idx = store.findIndex((item) => String(item._id) === String(id));
      if (idx === -1) return null;
      const [removed] = store.splice(idx, 1);
      return removed;
    },
    async find(filter = {}) {
      return store.filter((item) =>
        Object.entries(filter).every(([k, v]) => String(item[k]) === String(v))
      );
    },
  };
}

async function startTestServer() {
  const teachers = [
    {
      _id: 't1',
      name: 'Ram',
      mobile: '9876543210',
      subjects: ['Maths'],
      status: 'Active',
    },
    {
      _id: 't2',
      name: 'Shyam',
      mobile: '9876543211',
      subjects: ['Hindi'],
      status: 'Active',
    },
    {
      _id: 't3',
      name: 'Inactive Sir',
      mobile: '9876543212',
      subjects: ['English'],
      status: 'Inactive',
    },
  ];
  const assigns = [];

  const app = express();
  app.use(express.json());
  app.use(
    '/api/teachers',
    createTeacherRouter({
      TeacherModel: createInMemoryModel(teachers),
      TeacherAssignModel: createInMemoryModel(assigns),
    })
  );

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const token = jwt.sign({ id: 'admin-1', role: 'admin', name: 'Admin' }, JWT_SECRET);

  return {
    baseUrl: `http://127.0.0.1:${port}/api/teachers`,
    token,
    teachers,
    assigns,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('STORY-402 Golden API Tests 1..6', async () => {
  const ctx = await startTestServer();
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${ctx.token}`,
  };

  try {
    // Test 1: Assign Saves
    const res1 = await fetch(`${ctx.baseUrl}/assign`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        teacherId: 't1',
        className: 'Class 1',
        subject: 'Maths',
        day: 'Monday',
        period: 1,
        startTime: '08:00',
        endTime: '08:45',
      }),
    });
    assert.equal(res1.status, 201);
    const body1 = await res1.json();
    assert.equal(body1.success, true);
    const assignId = body1.data._id;

    // Test 2: Overlapping Teacher Blocked
    const res2 = await fetch(`${ctx.baseUrl}/assign`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        teacherId: 't1',
        className: 'Class 2',
        subject: 'Maths',
        day: 'Monday',
        period: 1,
      }),
    });
    assert.equal(res2.status, 409);
    const body2 = await res2.json();
    assert.equal(body2.message, 'Teacher is already assigned at this time.');

    // Test 3: Overlapping Class Period Blocked
    const res3 = await fetch(`${ctx.baseUrl}/assign`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        teacherId: 't2',
        className: 'Class 1',
        subject: 'Hindi',
        day: 'Monday',
        period: 1,
      }),
    });
    assert.equal(res3.status, 409);
    const body3 = await res3.json();
    assert.equal(body3.message, 'A teacher is already assigned to this class and period.');

    // Test 4: Timetable Filter Works
    const res4 = await fetch(`${ctx.baseUrl}/timetable?class=Class%201&day=Monday`, { headers });
    assert.equal(res4.status, 200);
    const body4 = await res4.json();
    assert.equal(body4.data.length, 1);
    assert.equal(body4.data[0].teacherName, 'Ram');

    // Test 5: Inactive Teacher Assign Blocked
    const res5 = await fetch(`${ctx.baseUrl}/assign`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        teacherId: 't3',
        className: 'Class 3',
        subject: 'English',
        day: 'Tuesday',
        period: 2,
      }),
    });
    assert.equal(res5.status, 400);
    const body5 = await res5.json();
    assert.equal(body5.message, 'Cannot assign an inactive teacher.');

    // Test 6: Assign Delete Allowed, Teacher NOT deleted
    const res6 = await fetch(`${ctx.baseUrl}/assign/${assignId}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(res6.status, 200);
    assert.equal(ctx.assigns.length, 0);
    assert.equal(ctx.teachers.length, 3);

    const resTeacherDel = await fetch(`${ctx.baseUrl}/t1`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(resTeacherDel.status, 405);
  } finally {
    await ctx.close();
  }
});

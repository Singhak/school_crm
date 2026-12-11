const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createAttendanceRouter } = require('../../server/features/attendance/attendance-routes');
const { formatDateYMD, getTodayDateOnly } = require('../../server/features/attendance/attendance-validator');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function matchesFilter(item, filter = {}) {
  return Object.entries(filter).every(([key, val]) => {
    if (val && typeof val === 'object' && !(val instanceof Date)) {
      if (Array.isArray(val.$in)) {
        return val.$in.map(String).includes(String(item[key]));
      }
      if (val.$gte !== undefined || val.$lte !== undefined) {
        const itemTime =
          item[key] instanceof Date ? item[key].getTime() : new Date(item[key]).getTime();
        if (val.$gte !== undefined && itemTime < new Date(val.$gte).getTime()) return false;
        if (val.$lte !== undefined && itemTime > new Date(val.$lte).getTime()) return false;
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
    async findById(id) {
      return students.find((s) => String(s._id) === String(id)) || null;
    },
    async find(filter = {}) {
      return students.filter((s) => matchesFilter(s, filter));
    },
    async countDocuments(filter = {}) {
      return students.filter((s) => matchesFilter(s, filter)).length;
    },
  };
}

function createInMemoryAttendanceModel(attendances) {
  return {
    async findOne(filter = {}) {
      return attendances.find((a) => matchesFilter(a, filter)) || null;
    },
    async find(filter = {}) {
      return attendances.filter((a) => matchesFilter(a, filter));
    },
  };
}

function createInMemoryReminderModel(reminders, students) {
  function attachSort(list) {
    return {
      sort(sortSpec = {}) {
        const sorted = [...list].sort((a, b) => {
          const aTime = new Date(a.sentAt || a.created_at || 0).getTime();
          const bTime = new Date(b.sentAt || b.created_at || 0).getTime();
          return sortSpec.sentAt === -1 ? bTime - aTime : aTime - bTime;
        });
        return Promise.resolve(sorted);
      },
      populate() {
        return {
          sort(sortSpec = {}) {
            const populated = list.map((rem) => {
              const st = students.find((s) => String(s._id) === String(rem.studentId));
              return {
                ...rem,
                studentId: st
                  ? {
                      _id: st._id,
                      student_name: st.student_name,
                      admission_no: st.admission_no,
                      class_name: st.class_name,
                      section: st.section,
                      mobile: st.mobile,
                    }
                  : rem.studentId,
              };
            });
            const sorted = populated.sort((a, b) => {
              const aTime = new Date(a.sentAt || a.created_at || 0).getTime();
              const bTime = new Date(b.sentAt || b.created_at || 0).getTime();
              return sortSpec.sentAt === -1 ? bTime - aTime : aTime - bTime;
            });
            return Promise.resolve(sorted);
          },
        };
      },
      then(resolve, reject) {
        return Promise.resolve(list).then(resolve, reject);
      },
    };
  }

  return {
    async findOne(filter = {}) {
      return reminders.find((r) => matchesFilter(r, filter)) || null;
    },
    find(filter = {}) {
      const matched = reminders.filter((r) => matchesFilter(r, filter));
      return attachSort(matched);
    },
    async countDocuments(filter = {}) {
      return reminders.filter((r) => matchesFilter(r, filter)).length;
    },
    async create(doc) {
      const created = {
        _id: `rem-${reminders.length + 1}`,
        created_at: new Date(),
        ...doc,
      };
      reminders.push(created);
      return created;
    },
  };
}

function createTestServer(students, attendances, reminders) {
  const app = express();
  app.use(express.json());
  app.use(
    '/api/attendance',
    createAttendanceRouter({
      StudentModel: createInMemoryStudentModel(students),
      AttendanceModel: createInMemoryAttendanceModel(attendances),
      AttendanceReminderModel: createInMemoryReminderModel(reminders, students),
    })
  );
  return app;
}

test('STORY-303 Golden Tests 1 to 5 + History', async (t) => {
  const todayDate = getTodayDateOnly();
  const todayYMD = formatDateYMD(todayDate);
  const testClass = 'Class 1';

  const students = [
    {
      _id: 'stu-a',
      admission_no: 'ADM-303-A',
      student_name: 'Student A',
      mobile: '9876543210',
      parent_name: 'Parent A',
      class_name: testClass,
      section: 'A',
      status: 'active',
    },
    {
      _id: 'stu-b',
      admission_no: 'ADM-303-B',
      student_name: 'Student B',
      mobile: '9876543211',
      parent_name: 'Parent B',
      class_name: testClass,
      section: 'A',
      status: 'active',
    },
    {
      _id: 'stu-c',
      admission_no: 'ADM-303-C',
      student_name: 'Student C',
      mobile: '9876543212',
      parent_name: 'Parent C',
      class_name: testClass,
      section: 'A',
      status: 'active',
    },
  ];

  const attendances = [
    { _id: 'att-a', studentId: 'stu-a', className: testClass, date: todayDate, status: 'Absent' },
    { _id: 'att-b', studentId: 'stu-b', className: testClass, date: todayDate, status: 'Present' },
    { _id: 'att-c', studentId: 'stu-c', className: testClass, date: todayDate, status: 'Absent' },
  ];

  const reminders = [];

  const app = createTestServer(students, attendances, reminders);
  const authToken = jwt.sign(
    { id: 'test-admin-id', role: 'admin', name: 'Test Admin' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  let server;
  let baseUrl;

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });

  async function apiRequest(method, endpoint, body) {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  }

  try {
    await t.test('Golden Test 1: Absent List returns only Absent students (A + C), excludes Present (B)', async () => {
      const { status, json } = await apiRequest(
        'GET',
        `/attendance/absent?date=${todayYMD}&class=${encodeURIComponent(testClass)}`
      );
      assert.equal(status, 200);
      assert.equal(json.success, true);
      assert.equal(json.data.length, 2);

      const names = json.data.map((d) => d.student_name);
      assert.ok(names.includes('Student A'));
      assert.ok(names.includes('Student C'));
      assert.ok(!names.includes('Student B'));
      assert.equal(json.stats.totalAbsent, 2);
    });

    await t.test('Golden Test 2: Single Alert creates AttendanceReminder DB entry with exact template', async () => {
      const { status, json } = await apiRequest('POST', '/attendance/notify/stu-a', {
        date: todayYMD,
        channel: 'WhatsApp',
      });
      assert.equal(status, 201);
      assert.equal(json.success, true);
      assert.equal(json.message, 'Alert sent successfully.');
      assert.equal(json.data.channel, 'WhatsApp');
      assert.equal(json.data.status, 'Sent');
      assert.ok(json.data.message.includes('Hello Parent A,'));
      assert.ok(json.data.message.includes(`Student A (Class ${testClass})`));
      assert.ok(json.data.message.includes(`was absent from school on ${todayYMD}.`));

      const dbCount = reminders.filter((r) => r.studentId === 'stu-a').length;
      assert.equal(dbCount, 1);
    });

    await t.test('Golden Test 3: Duplicate Same Day Blocked with exact error message and no second DB entry', async () => {
      const { status, json } = await apiRequest('POST', '/attendance/notify/stu-a', {
        date: todayYMD,
        channel: 'WhatsApp',
      });
      assert.equal(status, 400);
      assert.equal(json.success, false);
      assert.equal(json.message, 'Alert has already been sent today.');

      const dbCount = reminders.filter((r) => r.studentId === 'stu-a').length;
      assert.equal(dbCount, 1);
    });

    await t.test('Golden Test 5: Present student alert blocked and no DB entry created', async () => {
      const { status, json } = await apiRequest('POST', '/attendance/notify/stu-b', {
        date: todayYMD,
        channel: 'WhatsApp',
      });
      assert.equal(status, 400);
      assert.equal(json.success, false);

      const dbCount = reminders.filter((r) => r.studentId === 'stu-b').length;
      assert.equal(dbCount, 0);
    });

    await t.test('Golden Test 4: Bulk Alert enforces Max 50, alerts remaining Absent (C), skips A & B', async () => {
      const tooManyIds = Array.from({ length: 51 }, (_, i) => `id-${i}`);
      const overLimit = await apiRequest('POST', '/attendance/notify/bulk', {
        date: todayYMD,
        studentIds: tooManyIds,
      });
      assert.equal(overLimit.status, 400);
      assert.equal(overLimit.json.success, false);

      const bulkRes = await apiRequest('POST', '/attendance/notify/bulk', {
        date: todayYMD,
        className: testClass,
      });
      assert.equal(bulkRes.status, 200);
      assert.equal(bulkRes.json.success, true);
      assert.equal(bulkRes.json.data.sentCount, 1);
      assert.equal(bulkRes.json.data.skippedCount, 1);

      const cCount = reminders.filter((r) => r.studentId === 'stu-c').length;
      assert.equal(cCount, 1);
      const bCount = reminders.filter((r) => r.studentId === 'stu-b').length;
      assert.equal(bCount, 0);
    });

    await t.test('GET /api/attendance/notify/history returns alert history for student', async () => {
      const { status, json } = await apiRequest(
        'GET',
        '/attendance/notify/history?studentId=stu-a'
      );
      assert.equal(status, 200);
      assert.equal(json.success, true);
      assert.equal(json.data.length, 1);
      assert.equal(json.data[0].channel, 'WhatsApp');
      assert.equal(json.data[0].status, 'Sent');
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

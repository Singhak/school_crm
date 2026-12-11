const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createAttendanceRouter } = require('../../server/features/attendance/attendance-routes');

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
  };
}

function createInMemoryAttendanceModel(attendances) {
  function wrapDoc(doc) {
    return Object.assign(doc, {
      async save() {
        return doc;
      },
    });
  }

  return {
    async findOne(filter = {}) {
      const found = attendances.find((a) => matchesFilter(a, filter));
      return found ? wrapDoc(found) : null;
    },
    async find(filter = {}) {
      return attendances.filter((a) => matchesFilter(a, filter));
    },
    async create(payload) {
      const doc = wrapDoc({
        _id: `att_${attendances.length + 1}`,
        ...payload,
      });
      attendances.push(doc);
      return doc;
    },
  };
}

function createInMemoryLeaveModel(leaves, students) {
  function wrapDoc(doc) {
    return Object.assign(doc, {
      async save() {
        return doc;
      },
    });
  }

  function attachQuery(list) {
    const result = list.map((l) => wrapDoc(l));
    result.populate = function populate() {
      const populated = list.map((l) => {
        const st = students.find((s) => String(s._id) === String(l.studentId));
        return {
          ...l,
          studentId: st
            ? {
                _id: st._id,
                student_name: st.student_name,
                admission_no: st.admission_no,
                class_name: st.class_name,
                section: st.section,
              }
            : l.studentId,
        };
      });
      return {
        sort() {
          return Promise.resolve(populated);
        },
      };
    };
    result.sort = function sort() {
      return Promise.resolve(result);
    };
    return result;
  }

  return {
    async findById(id) {
      const found = leaves.find((l) => String(l._id) === String(id));
      return found ? wrapDoc(found) : null;
    },
    async findOne(filter = {}) {
      const found = leaves.find((l) => matchesFilter(l, filter));
      return found ? wrapDoc(found) : null;
    },
    find(filter = {}) {
      const filtered = leaves.filter((l) => matchesFilter(l, filter));
      return attachQuery(filtered);
    },
    async create(payload) {
      const doc = wrapDoc({
        _id: `leave_${leaves.length + 1}`,
        created_at: new Date(),
        ...payload,
      });
      leaves.push(doc);
      return doc;
    },
  };
}

async function startTestServer() {
  const students = [
    {
      _id: 'stu_1',
      student_name: 'Student A',
      admission_no: 'ADM-101',
      class_name: 'Class 5',
      section: 'A',
      status: 'active',
    },
  ];
  const attendances = [
    {
      _id: 'att_existing_1',
      studentId: 'stu_1',
      className: 'Class 5',
      date: new Date('2026-12-16T00:00:00.000Z'),
      status: 'Absent',
      markedBy: 'Teacher',
      markedAt: new Date(),
    },
  ];
  const leaves = [];

  const app = express();
  app.use(express.json());
  app.use(
    '/api/attendance',
    createAttendanceRouter({
      StudentModel: createInMemoryStudentModel(students),
      AttendanceModel: createInMemoryAttendanceModel(attendances),
      LeaveModel: createInMemoryLeaveModel(leaves, students),
    })
  );

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/attendance`;
  const token = jwt.sign({ id: 'admin_1', role: 'admin', name: 'Admin' }, JWT_SECRET);

  return { server, baseUrl, token, leaves, attendances };
}

test('STORY-304 Golden Tests 1-6: Leave Application + Approval API', async () => {
  const { server, baseUrl, token, leaves, attendances } = await startTestServer();

  try {
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    // Test 2: Reason Required
    const noReasonRes = await fetch(`${baseUrl}/leave`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        studentId: 'stu_1',
        fromDate: '2026-12-15',
        toDate: '2026-12-17',
        reason: '   ',
      }),
    });
    const noReasonJson = await noReasonRes.json();
    assert.equal(noReasonRes.status, 400);
    assert.equal(noReasonJson.success, false);
    assert.equal(noReasonJson.message, 'Reason required for leave');
    assert.equal(leaves.length, 0);

    // Test 3: From > To Blocked
    const badRangeRes = await fetch(`${baseUrl}/leave`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        studentId: 'stu_1',
        fromDate: '2026-12-17',
        toDate: '2026-12-15',
        reason: 'Bimar',
      }),
    });
    const badRangeJson = await badRangeRes.json();
    assert.equal(badRangeRes.status, 400);
    assert.equal(badRangeJson.message, 'From date cannot be later than To date.');
    assert.equal(leaves.length, 0);

    // Test 1: Apply Leave Creates Pending
    const applyRes = await fetch(`${baseUrl}/leave`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        studentId: 'stu_1',
        fromDate: '2026-12-15',
        toDate: '2026-12-17',
        reason: 'Bimar',
      }),
    });
    const applyJson = await applyRes.json();
    assert.equal(applyRes.status, 201);
    assert.equal(applyJson.success, true);
    assert.equal(applyJson.data.status, 'Pending');
    const createdLeaveId = applyJson.data._id;

    // Test 4: Overlapping Blocked
    const overlapRes = await fetch(`${baseUrl}/leave`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        studentId: 'stu_1',
        fromDate: '2026-12-16',
        toDate: '2026-12-18',
        reason: 'Travel',
      }),
    });
    const overlapJson = await overlapRes.json();
    assert.equal(overlapRes.status, 400);
    assert.equal(overlapJson.message, 'A leave request already exists for this date.');
    assert.equal(leaves.length, 1);

    // Test 6 (before approving): Reject Needs Reason -> Status stays Pending
    const rejectNoReasonRes = await fetch(`${baseUrl}/leave/${createdLeaveId}/reject`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ reason: '' }),
    });
    const rejectNoReasonJson = await rejectNoReasonRes.json();
    assert.equal(rejectNoReasonRes.status, 400);
    assert.equal(rejectNoReasonJson.success, false);
    assert.equal(leaves[0].status, 'Pending');

    // Test 5: Approve Changes Attendance To Leave (updates existing Absent row, does not delete)
    const approveRes = await fetch(`${baseUrl}/leave/${createdLeaveId}/approve`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ approvedBy: 'Principal' }),
    });
    const approveJson = await approveRes.json();
    assert.equal(approveRes.status, 200);
    assert.equal(approveJson.success, true);
    assert.equal(approveJson.data.status, 'Approved');

    // Verify attendance for 15, 16, 17 are all Leave and existing row was updated not deleted
    assert.equal(attendances.length, 3);
    assert.equal(attendances.find((a) => a._id === 'att_existing_1').status, 'Leave');
    assert.ok(attendances.every((a) => a.status === 'Leave'));

    // Verify GET /leave returns list + stats
    const listRes = await fetch(`${baseUrl}/leave`, { headers });
    const listJson = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listJson.data.length, 1);
    assert.equal(listJson.stats.total, 1);
    assert.equal(listJson.stats.approved, 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

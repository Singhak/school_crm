const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createAdmissionRouter } = require('../../server/features/admission/admission-routes');
const { createStudentRouter } = require('../../server/features/student/student-routes');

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
    async findByIdAndUpdate(id, update) {
      const idx = store.findIndex((item) => String(item._id) === String(id));
      if (idx === -1) return null;
      const patch = update && update.$set ? update.$set : update;
      store[idx] = {
        ...store[idx],
        ...patch,
        updated_at: new Date(),
      };
      return store[idx];
    },
    find(filter = {}) {
      let results = store.slice();
      for (const [key, val] of Object.entries(filter)) {
        if (key === '$or' && Array.isArray(val)) {
          results = results.filter((item) =>
            val.some((cond) => {
              const [field, regex] = Object.entries(cond)[0];
              return regex.test(String(item[field] || ''));
            })
          );
        } else if (val instanceof RegExp) {
          results = results.filter((item) => val.test(String(item[key] || '')));
        } else {
          results = results.filter((item) => String(item[key]) === String(val));
        }
      }
      return {
        async sort() {
          return results.slice().reverse();
        },
      };
    },
  };
}

function createTestServer() {
  const studentStore = [
    {
      _id: 'stu-1',
      admission_no: 'ADM-2026-001',
      admissionId: 'adm-1',
      enquiryId: 'enq-1',
      student_name: 'Riya Verma',
      mobile: '9876543210',
      parent_name: 'Suresh Verma',
      address: 'Noida',
      class_name: 'Class 1',
      section: 'A',
      roll_no: '10',
      status: 'active',
      created_at: new Date('2026-04-01'),
    },
  ];
  const admissionStore = [
    {
      _id: 'adm-1',
      admission_no: 'ADM-2026-001',
      enquiryId: 'enq-1',
      studentId: 'stu-1',
      class_name: 'Class 1',
      section: 'A',
      roll_no: '10',
      admission_date: new Date('2026-04-01'),
      fee_plan: 'Monthly',
      status: 'active',
    },
  ];
  const auditStore = [];

  const StudentModel = createInMemoryModel(studentStore);
  const AdmissionModel = createInMemoryModel(admissionStore);
  const AuditLogModel = createInMemoryModel(auditStore);

  const app = express();
  app.use(express.json());
  app.use(
    '/api/admissions',
    createAdmissionRouter({
      AdmissionModel,
      StudentModel,
      AuditLogModel,
    })
  );
  app.use(
    '/api/students',
    createStudentRouter({
      StudentModel,
      AdmissionModel,
      AuditLogModel,
    })
  );

  return { app, studentStore, admissionStore, auditStore };
}

function makeToken(role = 'admin') {
  return jwt.sign({ id: 'user-1', role, name: 'Admin User' }, JWT_SECRET, { expiresIn: '1h' });
}

async function requestJson(app, method, path, { token, body } = {}) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('STORY-105 Student Detail, Edit, and Admission Slip APIs', async (t) => {
  const { app } = createTestServer();
  const adminToken = makeToken('admin');

  await t.test('GET /api/students/:id returns student and admission detail', async () => {
    const { status, json } = await requestJson(app, 'GET', '/api/students/stu-1', {
      token: adminToken,
    });
    assert.equal(status, 200);
    assert.equal(json.success, true);
    assert.equal(json.data.student.student_name, 'Riya Verma');
    assert.equal(json.data.admission.admission_no, 'ADM-2026-001');
  });

  await t.test('GET /api/students/:id returns 404 for unknown student', async () => {
    const { status, json } = await requestJson(app, 'GET', '/api/students/missing-id', {
      token: adminToken,
    });
    assert.equal(status, 404);
    assert.equal(json.success, false);
  });

  await t.test('PUT /api/students/:id rejects invalid mobile or missing class', async () => {
    const { status, json } = await requestJson(app, 'PUT', '/api/students/stu-1', {
      token: adminToken,
      body: {
        student_name: 'Riya Verma',
        class_name: '',
        section: 'A',
        mobile: '12345',
      },
    });
    assert.equal(status, 400);
    assert.equal(json.success, false);
    assert.equal(json.error.code, 'VALIDATION_ERROR');
  });

  await t.test('PUT /api/students/:id updates student and reflects in list and slip', async () => {
    const { status, json } = await requestJson(app, 'PUT', '/api/students/stu-1', {
      token: adminToken,
      body: {
        student_name: 'Riya Sharma',
        class_name: 'Class 2',
        section: 'B',
        mobile: '9988776655',
        address: 'Greater Noida',
      },
    });
    assert.equal(status, 200);
    assert.equal(json.success, true);
    assert.equal(json.data.student_name, 'Riya Sharma');
    assert.equal(json.data.class_name, 'Class 2');

    const listRes = await requestJson(app, 'GET', '/api/students?search=Riya', {
      token: adminToken,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.data[0].student_name, 'Riya Sharma');
    assert.equal(listRes.json.data[0].mobile, '9988776655');

    const slipRes = await requestJson(app, 'GET', '/api/admissions/adm-1/slip', {
      token: adminToken,
    });
    assert.equal(slipRes.status, 200);
    assert.equal(slipRes.json.success, true);
    assert.equal(slipRes.json.data.student_name, 'Riya Sharma');
    assert.equal(slipRes.json.data.class_name, 'Class 2');
    assert.equal(slipRes.json.data.admission_no, 'ADM-2026-001');
  });
});

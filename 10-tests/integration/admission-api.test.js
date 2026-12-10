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
  const enquiryStore = [
    {
      _id: 'enq-1',
      student_name: 'Riya Verma',
      dob: new Date('2019-08-15'),
      gender: 'Female',
      class_seeking: 'Class 1',
      parent_name: 'Suresh Verma',
      mobile: '9876543210',
      address: 'Noida',
      status: 'visited',
    },
    {
      _id: 'enq-2',
      student_name: 'Kabir Khan',
      dob: new Date('2018-03-20'),
      gender: 'Male',
      class_seeking: 'Class 2',
      parent_name: 'Imran Khan',
      mobile: '9876501234',
      address: 'Delhi',
      status: 'new',
    },
    {
      _id: 'enq-lost',
      student_name: 'Meera Joshi',
      class_seeking: 'Class 3',
      parent_name: 'Anil Joshi',
      mobile: '9123456789',
      status: 'lost',
    },
  ];
  const admissionStore = [];
  const studentStore = [];
  const auditStore = [];

  const EnquiryModel = createInMemoryModel(enquiryStore);
  const AdmissionModel = createInMemoryModel(admissionStore);
  const StudentModel = createInMemoryModel(studentStore);
  const AuditLogModel = createInMemoryModel(auditStore);

  const app = express();
  app.use(express.json());
  app.use(
    '/api/admissions',
    createAdmissionRouter({ AdmissionModel, StudentModel, EnquiryModel, AuditLogModel })
  );
  app.use('/api/students', createStudentRouter({ StudentModel }));

  return { app, enquiryStore, admissionStore, studentStore, auditStore };
}

function request(server, method, urlPath, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const headers = {};
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: urlPath,
        method,
        headers,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            body: data ? JSON.parse(data) : null,
          });
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('STORY-103 Admission Convert + Student List + Golden Tests', async (t) => {
  const { app, enquiryStore, admissionStore, studentStore, auditStore } = createTestServer();
  const server = app.listen(0);
  t.after(() => server.close());

  const adminToken = jwt.sign({ id: 'admin-1', role: 'admin' }, JWT_SECRET);
  const teacherToken = jwt.sign({ id: 'teacher-1', role: 'teacher' }, JWT_SECRET);

  await t.test('rejects unauthenticated request with 401', async () => {
    const res = await request(server, 'POST', '/api/admissions/from-enquiry/enq-1', {
      section: 'A',
    });
    assert.equal(res.status, 401);
  });

  await t.test('rejects teacher role with 403', async () => {
    const res = await request(
      server,
      'POST',
      '/api/admissions/from-enquiry/enq-1',
      { section: 'A' },
      teacherToken
    );
    assert.equal(res.status, 403);
  });

  await t.test('Golden Test 3: Lost enquiry cannot be converted to Admission', async () => {
    const res = await request(
      server,
      'POST',
      '/api/admissions/from-enquiry/enq-lost',
      { section: 'A', admission_date: '2026-04-01' },
      adminToken
    );
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.message, 'Lost enquiry se Admission nahi hoga');
  });

  await t.test('rejects admission when section is missing', async () => {
    const res = await request(
      server,
      'POST',
      '/api/admissions/from-enquiry/enq-1',
      { admission_date: '2026-04-01' },
      adminToken
    );
    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, 'Section chahiye');
  });

  await t.test('Golden Test 1 & 2 & 4: Convert enquiry auto-fills student, generates ADM-2026-001, updates status to admitted', async () => {
    const res = await request(
      server,
      'POST',
      '/api/admissions/from-enquiry/enq-1',
      {
        section: 'A',
        roll_no: '101',
        admission_date: '2026-04-01',
        fee_plan: 'Quarterly',
      },
      adminToken
    );

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.admission.admission_no, 'ADM-2026-001');
    assert.equal(res.body.data.admission.enquiryId, 'enq-1');
    assert.equal(res.body.data.student.student_name, 'Riya Verma');
    assert.equal(res.body.data.student.mobile, '9876543210');
    assert.equal(res.body.data.enquiry.status, 'admitted');
    assert.equal(enquiryStore.length, 3);
    assert.equal(admissionStore.length, 1);
    assert.equal(studentStore.length, 1);
    assert.equal(auditStore.length, 2);
  });

  await t.test('Golden Test 4: Already admitted enquiry cannot be converted again', async () => {
    const res = await request(
      server,
      'POST',
      '/api/admissions/from-enquiry/enq-1',
      { section: 'A', admission_date: '2026-04-01' },
      adminToken
    );
    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
  });

  await t.test('Golden Test 2: Second admission generates ADM-2026-002 without duplicate', async () => {
    const res = await request(
      server,
      'POST',
      '/api/admissions/from-enquiry/enq-2',
      {
        section: 'B',
        roll_no: '202',
        admission_date: '2026-04-05',
        fee_plan: 'Annual',
      },
      adminToken
    );

    assert.equal(res.status, 201);
    assert.equal(res.body.data.admission.admission_no, 'ADM-2026-002');
    assert.equal(studentStore.length, 2);
  });

  await t.test('GET /api/admissions/:id returns admission detail and 404 when missing', async () => {
    const found = await request(server, 'GET', '/api/admissions/1', null, adminToken);
    assert.equal(found.status, 200);
    assert.equal(found.body.data.admission_no, 'ADM-2026-001');

    const missing = await request(server, 'GET', '/api/admissions/999', null, adminToken);
    assert.equal(missing.status, 404);
  });

  await t.test('GET /api/students?search= returns matching students', async () => {
    const allRes = await request(server, 'GET', '/api/students', null, adminToken);
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.data.length, 2);

    const searchRes = await request(server, 'GET', '/api/students?search=Riya', null, adminToken);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].admission_no, 'ADM-2026-001');
  });
});

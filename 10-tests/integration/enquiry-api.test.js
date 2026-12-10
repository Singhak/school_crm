const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createEnquiryRouter } = require('../../src/features/enquiry/enquiry-routes');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function createInMemoryEnquiryModel(store) {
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
    find(filter = {}) {
      let results = store.slice();
      if (filter.status) {
        results = results.filter((item) => item.status === filter.status);
      }
      if (Array.isArray(filter.$or)) {
        results = results.filter((item) =>
          filter.$or.some((cond) => {
            const [field, regex] = Object.entries(cond)[0];
            return regex.test(String(item[field] || ''));
          })
        );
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
  const enquiryStore = [];
  const auditStore = [];

  const EnquiryModel = createInMemoryEnquiryModel(enquiryStore);
  const AuditLogModel = {
    async create(doc) {
      auditStore.push(doc);
      return doc;
    },
  };

  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '../../src/public')));
  app.use('/api/enquiries', createEnquiryRouter({ EnquiryModel, AuditLogModel }));

  return { app, enquiryStore, auditStore };
}

function request(server, method, reqPath, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: reqPath,
        method,
        headers,
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(raw);
          } catch {
            // non-JSON response (e.g. HTML)
          }
          resolve({ status: res.statusCode, body: json, text: raw });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('Enquiry API + Golden Test 4 (Sahi Enquiry)', async (t) => {
  const { app, auditStore } = createTestServer();
  const server = app.listen(0);
  t.after(() => server.close());

  const adminToken = jwt.sign({ id: 'u1', role: 'admin' }, JWT_SECRET);
  const teacherToken = jwt.sign({ id: 'u2', role: 'teacher' }, JWT_SECRET);

  await t.test('rejects unauthenticated request with 401', async () => {
    const res = await request(server, 'GET', '/api/enquiries');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'NO_TOKEN');
  });

  await t.test('rejects non-admin/principal role (teacher) with 403', async () => {
    const res = await request(server, 'POST', '/api/enquiries', {
      token: teacherToken,
      body: {
        student_name: 'Kiran',
        class_seeking: 'Class 3',
        parent_name: 'Suresh',
        mobile: '9876543210',
        source: 'Walk-in',
      },
    });
    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  });

  await t.test('rejects 9 digit mobile with 400', async () => {
    const res = await request(server, 'POST', '/api/enquiries', {
      token: adminToken,
      body: {
        student_name: 'Kiran',
        class_seeking: 'Class 3',
        parent_name: 'Suresh',
        mobile: '987654321',
        source: 'Walk-in',
      },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.message, 'Mobile 10 digit ka hona chahiye');
  });

  await t.test('Golden Test 4: valid enquiry saves and appears in GET /api/enquiries with followup_date', async () => {
    const createRes = await request(server, 'POST', '/api/enquiries', {
      token: adminToken,
      body: {
        student_name: 'Rohan Sharma',
        dob: '2016-05-10',
        gender: 'Male',
        class_seeking: 'Class 5',
        parent_name: 'Vikram Sharma',
        mobile: '9876543210',
        whatsapp_no: '9876543210',
        source: 'Walk-in',
        previous_school: 'Sunrise Academy',
        address: 'Sector 4',
        remark: 'Morning visit',
        followup_date: '2026-12-15',
      },
    });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.success, true);
    assert.equal(createRes.body.data.student_name, 'Rohan Sharma');
    assert.equal(auditStore.length, 1);
    assert.equal(auditStore[0].action, 'enquiry_created');

    const listRes = await request(server, 'GET', '/api/enquiries?search=Rohan', {
      token: adminToken,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.success, true);
    assert.equal(listRes.body.data.length, 1);
    assert.equal(listRes.body.data[0].student_name, 'Rohan Sharma');
    assert.ok(String(listRes.body.data[0].followup_date).startsWith('2026-12-15'));
  });

  await t.test('UI serves Enquiry Form with all required fields', async () => {
    const uiRes = await request(server, 'GET', '/');
    assert.equal(uiRes.status, 200);
    const expectedIds = [
      'id="student_name"',
      'id="dob"',
      'id="gender"',
      'id="class_seeking"',
      'id="parent_name"',
      'id="mobile"',
      'id="whatsapp_no"',
      'id="source"',
      'id="previous_school"',
      'id="address"',
      'id="remark"',
      'id="followup_date"',
    ];
    for (const idAttr of expectedIds) {
      assert.ok(uiRes.text.includes(idAttr), `Missing ${idAttr} in UI`);
    }
  });
});

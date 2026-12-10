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
    async findById(id) {
      return store.find((item) => String(item._id) === String(id)) || null;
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
      if (filter.status) {
        if (typeof filter.status === 'string') {
          results = results.filter((item) => item.status === filter.status);
        } else if (Array.isArray(filter.status.$in)) {
          results = results.filter((item) => filter.status.$in.includes(item.status));
        } else if (Array.isArray(filter.status.$nin)) {
          results = results.filter((item) => !filter.status.$nin.includes(item.status));
        }
      }
      if (filter.followup_date) {
        results = results.filter((item) => {
          const val = item.followup_date ? new Date(item.followup_date) : null;
          if (filter.followup_date.$ne === null && val === null) return false;
          if (!val) return false;
          if (filter.followup_date.$gte && val < filter.followup_date.$gte) return false;
          if (filter.followup_date.$lte && val > filter.followup_date.$lte) return false;
          if (filter.followup_date.$lt && !(val < filter.followup_date.$lt)) return false;
          if (filter.followup_date.$gt && !(val > filter.followup_date.$gt)) return false;
          return true;
        });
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

test('STORY-102 Follow-up + List API + Golden Tests', async (t) => {
  const { app, enquiryStore, auditStore } = createTestServer();
  const server = app.listen(0);
  t.after(() => server.close());

  const adminToken = jwt.sign({ id: 'u1', role: 'admin' }, JWT_SECRET);

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const todayStr = `${yyyy}-${mm}-${dd}`;

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;

  // Seed enquiries directly for today, yesterday (overdue), and tomorrow
  enquiryStore.push(
    {
      _id: '101',
      student_name: 'Aaj Student',
      class_seeking: 'Class 4',
      parent_name: 'Rajesh',
      mobile: '9876543211',
      source: 'Walk-in',
      status: 'new',
      followup_date: new Date(`${todayStr}T00:00:00.000Z`),
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      _id: '102',
      student_name: 'Kal Overdue Student',
      class_seeking: 'Class 6',
      parent_name: 'Mahesh',
      mobile: '9876543212',
      source: 'Phone',
      status: 'followup',
      followup_date: new Date(`${yesterdayStr}T00:00:00.000Z`),
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      _id: '103',
      student_name: 'Kal Upcoming Student',
      class_seeking: 'Class 2',
      parent_name: 'Suresh',
      mobile: '9876543213',
      source: 'Website',
      status: 'new',
      followup_date: new Date(`${tomorrowStr}T00:00:00.000Z`),
      created_at: new Date(),
      updated_at: new Date(),
    }
  );

  await t.test('Golden Test 1: Today List returns only today enquiry', async () => {
    const res = await request(server, 'GET', '/api/enquiries?followup=today', {
      token: adminToken,
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].student_name, 'Aaj Student');
  });

  await t.test('Golden Test 4: Overdue filter returns past unclosed enquiry', async () => {
    const res = await request(server, 'GET', '/api/enquiries?followup=overdue', {
      token: adminToken,
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].student_name, 'Kal Overdue Student');
  });

  await t.test('GET /api/enquiries/:id returns single enquiry and 404 when missing', async () => {
    const res = await request(server, 'GET', '/api/enquiries/101', { token: adminToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.student_name, 'Aaj Student');

    const missing = await request(server, 'GET', '/api/enquiries/999', { token: adminToken });
    assert.equal(missing.status, 404);
  });

  await t.test('Golden Test 2: PATCH /api/enquiries/:id/followup rejects empty remark', async () => {
    const res = await request(server, 'PATCH', '/api/enquiries/101/followup', {
      token: adminToken,
      body: {
        followup_remark: '',
        next_followup_date: tomorrowStr,
      },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.message, 'Follow-up Remark chahiye');
  });

  await t.test('Golden Test 3: PATCH /api/enquiries/:id/followup rejects lost without reason', async () => {
    const res = await request(server, 'PATCH', '/api/enquiries/101/followup', {
      token: adminToken,
      body: {
        followup_remark: 'Parent refused',
        status: 'lost',
        lost_reason: '',
      },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.message, 'Lost Reason chahiye');
  });

  await t.test('PATCH /api/enquiries/:id/followup updates remark, date, status, and audit log', async () => {
    const res = await request(server, 'PATCH', '/api/enquiries/101/followup', {
      token: adminToken,
      body: {
        followup_remark: 'Called parent, visiting tomorrow',
        next_followup_date: tomorrowStr,
        status: 'followup',
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.followup_remark, 'Called parent, visiting tomorrow');
    assert.equal(res.body.data.status, 'followup');
    assert.ok(auditStore.some((a) => a.action === 'enquiry_followup_updated' && a.record_id === '101'));
  });
});

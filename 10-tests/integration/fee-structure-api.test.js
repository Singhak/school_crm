const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createFeeStructureRouter } = require('../../server/features/fees/fee-structure-routes');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function createInMemoryFeeStructureModel(store) {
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
        results = results.filter((item) => String(item[key]) === String(val));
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
  const store = [];
  const app = express();
  app.use(express.json());
  app.use(
    '/api/fees/structure',
    createFeeStructureRouter({
      FeeStructureModel: createInMemoryFeeStructureModel(store),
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

test('Fee Structure API - CRUD flow with auto-calculated totalAmount', async () => {
  const app = createTestServer();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const adminToken = jwt.sign({ id: 'u1', role: 'admin' }, JWT_SECRET, { expiresIn: '1h' });
  const parentToken = jwt.sign({ id: 'u2', role: 'parent' }, JWT_SECRET, { expiresIn: '1h' });

  try {
    // Unauthorized without token
    const noAuthRes = await requestJson(baseUrl, '/api/fees/structure');
    assert.equal(noAuthRes.status, 401);

    // Forbidden for parent role
    const forbiddenRes = await requestJson(baseUrl, '/api/fees/structure', { token: parentToken });
    assert.equal(forbiddenRes.status, 403);

    // Create Class 1 fee structure
    const createRes = await requestJson(baseUrl, '/api/fees/structure', {
      method: 'POST',
      token: adminToken,
      body: {
        className: 'Class 1',
        academicYear: '2026-27',
        feeItems: [
          { name: 'Tuition', amount: 2000, type: 'monthly' },
          { name: 'Admission', amount: 5000, type: 'one-time' },
          { name: 'Exam', amount: 1000, type: 'annual' },
          { name: 'Transport', amount: 800, type: 'monthly' },
        ],
      },
    });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.success, true);
    assert.equal(createRes.data.data.className, 'Class 1');
    assert.equal(createRes.data.data.totalAmount, 8800);
    const createdId = createRes.data.data._id;

    // Duplicate Class 1 + 2026-27 returns 409
    const dupRes = await requestJson(baseUrl, '/api/fees/structure', {
      method: 'POST',
      token: adminToken,
      body: {
        className: 'Class 1',
        academicYear: '2026-27',
        feeItems: [{ name: 'Tuition', amount: 2000, type: 'monthly' }],
      },
    });
    assert.equal(dupRes.status, 409);

    // List with class & year filters
    const listRes = await requestJson(
      baseUrl,
      '/api/fees/structure?class=Class%201&year=2026-27',
      { token: adminToken }
    );
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.data.length, 1);
    assert.equal(listRes.data.data[0].totalAmount, 8800);

    // Get by ID
    const detailRes = await requestJson(baseUrl, `/api/fees/structure/${createdId}`, {
      token: adminToken,
    });
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.data.data._id, createdId);

    // Update with new item & recalculated totalAmount
    const updateRes = await requestJson(baseUrl, `/api/fees/structure/${createdId}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        className: 'Class 1',
        academicYear: '2026-27',
        feeItems: [
          { name: 'Tuition', amount: 2500, type: 'monthly' },
          { name: 'Admission', amount: 5000, type: 'one-time' },
          { name: 'Exam', amount: 1000, type: 'annual' },
          { name: 'Transport', amount: 800, type: 'monthly' },
          { name: 'Library', amount: 500, type: 'annual' },
        ],
        isActive: true,
      },
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.data.data.totalAmount, 9800);
    assert.equal(updateRes.data.data.feeItems.length, 5);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

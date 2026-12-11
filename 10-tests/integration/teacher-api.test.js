const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { createTeacherRouter } = require('../../server/features/teachers/teacher-routes');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function createInMemoryTeacherModel(store) {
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
              const [[field, regex]] = Object.entries(cond);
              if (Array.isArray(item[field])) {
                return item[field].some((v) => regex.test(String(v)));
              }
              return regex.test(String(item[field] || ''));
            })
          );
        } else if (val instanceof RegExp) {
          results = results.filter((item) => {
            if (Array.isArray(item[key])) {
              return item[key].some((v) => val.test(String(v)));
            }
            return val.test(String(item[key] || ''));
          });
        } else {
          results = results.filter((item) => String(item[key]) === String(val));
        }
      }
      return {
        sort() {
          return Promise.resolve(results);
        },
      };
    },
  };
}

function makeToken(role = 'admin') {
  return jwt.sign({ id: 'u1', role }, JWT_SECRET, { expiresIn: '1h' });
}

function startServer(store) {
  const app = express();
  app.use(express.json());
  app.use('/api/teachers', createTeacherRouter({ TeacherModel: createInMemoryTeacherModel(store) }));
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('STORY-401 Teacher API Golden Tests (1-6)', async () => {
  const store = [];
  const { server, baseUrl } = await startServer(store);
  const token = makeToken('admin');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  try {
    // Test 1: Add Teacher Saves
    const createRes = await fetch(`${baseUrl}/api/teachers`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'Ram',
        mobile: '9876543210',
        subjects: ['Maths'],
        qualification: 'B.Ed',
      }),
    });
    const createJson = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.equal(createJson.success, true);
    assert.equal(createJson.data.name, 'Ram');
    assert.equal(createJson.data.status, 'Active');
    const teacherId = createJson.data._id;

    // Test 2: Duplicate Mobile Blocked
    const dupRes = await fetch(`${baseUrl}/api/teachers`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'Shyam',
        mobile: '9876543210',
        subjects: ['Hindi'],
      }),
    });
    const dupJson = await dupRes.json();
    assert.equal(dupRes.status, 409);
    assert.equal(dupJson.success, false);
    assert.equal(dupJson.message, 'A teacher with this mobile number already exists.');
    assert.equal(store.length, 1);

    // Test 3: Mobile 10 Digit Validation
    const badMobileRes = await fetch(`${baseUrl}/api/teachers`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: 'Mohan',
        mobile: '12345',
      }),
    });
    const badMobileJson = await badMobileRes.json();
    assert.equal(badMobileRes.status, 400);
    assert.equal(badMobileJson.success, false);
    assert.equal(badMobileJson.message, 'Mobile number must be 10 digits.');

    // Test 4: Search + Filter Works
    const searchRes = await fetch(`${baseUrl}/api/teachers?search=Ram&subject=Maths`, {
      headers,
    });
    const searchJson = await searchRes.json();
    assert.equal(searchRes.status, 200);
    assert.equal(searchJson.data.length, 1);
    assert.equal(searchJson.data[0].name, 'Ram');

    // Test 5: Edit Does Not Change Mobile
    const mobileEditRes = await fetch(`${baseUrl}/api/teachers/${teacherId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        name: 'Ram Sharma',
        mobile: '9999999999',
      }),
    });
    assert.equal(mobileEditRes.status, 400);

    const validEditRes = await fetch(`${baseUrl}/api/teachers/${teacherId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        name: 'Ram Sharma',
        subjects: ['Maths', 'Science'],
      }),
    });
    const validEditJson = await validEditRes.json();
    assert.equal(validEditRes.status, 200);
    assert.equal(validEditJson.data.name, 'Ram Sharma');
    assert.equal(validEditJson.data.mobile, '9876543210');

    // Test 6: Inactive Works, Delete Blocked
    const inactiveRes = await fetch(`${baseUrl}/api/teachers/${teacherId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ status: 'Inactive' }),
    });
    const inactiveJson = await inactiveRes.json();
    assert.equal(inactiveRes.status, 200);
    assert.equal(inactiveJson.data.status, 'Inactive');

    const deleteRes = await fetch(`${baseUrl}/api/teachers/${teacherId}`, {
      method: 'DELETE',
      headers,
    });
    const deleteJson = await deleteRes.json();
    assert.equal(deleteRes.status, 405);
    assert.equal(deleteJson.success, false);
  } finally {
    server.close();
  }
});

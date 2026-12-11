const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const app = require('../../index');
const { Homework } = require('./homework-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-603-${Date.now()}`;
const authToken = jwt.sign(
  { id: 'test-principal-603', role: 'principal', name: 'Test Principal 603' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

let server;
let baseUrl;
const createdHomeworkIds = [];

function getOffsetDateYMD(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function apiRequest(method, endpoint, body) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  };
  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${endpoint}`, options);
  const json = await res.json();
  return { status: res.status, json };
}

test.before(async () => {
  const uri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    'mongodb://localhost:27017/school_crm';
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (createdHomeworkIds.length) {
    await Homework.deleteMany({ _id: { $in: createdHomeworkIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1, 2 & 3: Assign Homework saves, Past Due Date blocked, Empty Title/Description blocked', async () => {
  const beforeCount = await Homework.countDocuments({ title: new RegExp(TEST_TAG) });

  // Test 2: Due Date Past blocked
  const pastRes = await apiRequest('POST', '/api/homework', {
    className: 'Class 1',
    subject: 'Maths',
    title: `${TEST_TAG} Past Due`,
    description: '10 Questions',
    dueDate: getOffsetDateYMD(-1),
  });
  assert.equal(pastRes.status, 400);
  assert.equal(pastRes.json.success, false);
  assert.equal(pastRes.json.message, 'Due date must be in the future.');

  // Test 3: Empty Title / Description blocked
  const emptyTitleRes = await apiRequest('POST', '/api/homework', {
    className: 'Class 1',
    subject: 'Maths',
    title: '   ',
    description: '10 Questions',
    dueDate: getOffsetDateYMD(1),
  });
  assert.equal(emptyTitleRes.status, 400);
  assert.equal(emptyTitleRes.json.success, false);
  assert.equal(emptyTitleRes.json.message, 'Title and description are required.');

  const emptyDescRes = await apiRequest('POST', '/api/homework', {
    className: 'Class 1',
    subject: 'Maths',
    title: `${TEST_TAG} No Desc`,
    description: '',
    dueDate: getOffsetDateYMD(1),
  });
  assert.equal(emptyDescRes.status, 400);
  assert.equal(emptyDescRes.json.success, false);
  assert.equal(emptyDescRes.json.message, 'Title and description are required.');

  const afterInvalidCount = await Homework.countDocuments({ title: new RegExp(TEST_TAG) });
  assert.equal(afterInvalidCount, beforeCount);

  // Test 1: Assign Homework saves
  const createMaths = await apiRequest('POST', '/api/homework', {
    className: 'Class 1',
    subject: 'Maths',
    title: `${TEST_TAG} Maths Homework 1`,
    description: '10 Questions',
    dueDate: getOffsetDateYMD(1),
    attachmentLink: 'https://example.com/maths-hw-1',
    assignedBy: 'Mrs. Sharma',
  });
  assert.equal(createMaths.status, 201);
  assert.equal(createMaths.json.success, true);
  assert.equal(createMaths.json.data.className, 'Class 1');
  assert.equal(createMaths.json.data.subject, 'Maths');
  assert.equal(createMaths.json.data.status, 'Active');
  assert.equal(createMaths.json.data.displayStatus, 'Pending');
  assert.equal(createMaths.json.data.isOverdue, false);
  createdHomeworkIds.push(createMaths.json.data._id);

  // Create second homework for filter tests
  const createScience = await apiRequest('POST', '/api/homework', {
    className: 'Class 2',
    subject: 'Science',
    title: `${TEST_TAG} Science Homework 1`,
    description: 'Chapter 2 Reading',
    dueDate: getOffsetDateYMD(2),
    assignedBy: 'Mr. Verma',
  });
  assert.equal(createScience.status, 201);
  createdHomeworkIds.push(createScience.json.data._id);
});

test('Test 4 & 5: Overdue status computed from DB past dueDate & Class/Subject filter works', async () => {
  const overdueRes = await apiRequest('POST', '/api/homework', {
    className: 'Class 1',
    subject: 'English',
    title: `${TEST_TAG} Overdue HW`,
    description: 'Essay writing',
    dueDate: getOffsetDateYMD(1),
    assignedBy: 'Ms. Gupta',
  });
  assert.equal(overdueRes.status, 201);
  const overdueId = overdueRes.json.data._id;
  createdHomeworkIds.push(overdueId);

  // Simulate past dueDate directly in DB (as required by Test 4)
  await Homework.findByIdAndUpdate(overdueId, {
    dueDate: new Date(`${getOffsetDateYMD(-2)}T00:00:00.000Z`),
  });

  // Test 4: Verify Overdue flag
  const detailOverdue = await apiRequest('GET', `/api/homework/${overdueId}`);
  assert.equal(detailOverdue.status, 200);
  assert.equal(detailOverdue.json.data.isOverdue, true);
  assert.equal(detailOverdue.json.data.displayStatus, 'Overdue');

  // Test 5: Filter Class 1 + Subject Maths
  const filtered = await apiRequest('GET', '/api/homework?class=Class%201&subject=Maths');
  assert.equal(filtered.status, 200);
  assert.equal(filtered.json.success, true);

  const ours = filtered.json.data.filter((h) => h.title.startsWith(TEST_TAG));
  assert.equal(ours.length, 1);
  assert.equal(ours[0].className, 'Class 1');
  assert.equal(ours[0].subject, 'Maths');
  assert.equal(ours[0].title, `${TEST_TAG} Maths Homework 1`);
});

test('Test 6: Inactive works & Delete is blocked (405)', async () => {
  const targetId = createdHomeworkIds[0];

  const inactiveRes = await apiRequest('PUT', `/api/homework/${targetId}`, {
    status: 'Inactive',
  });
  assert.equal(inactiveRes.status, 200);
  assert.equal(inactiveRes.json.data.status, 'Inactive');
  assert.equal(inactiveRes.json.data.displayStatus, 'Inactive');

  const deleteRes = await apiRequest('DELETE', `/api/homework/${targetId}`);
  assert.equal(deleteRes.status, 405);
  assert.equal(deleteRes.json.success, false);
  assert.equal(deleteRes.json.error.code, 'DELETE_NOT_ALLOWED');

  const stillExists = await Homework.findById(targetId);
  assert.ok(stillExists);
  assert.equal(stillExists.status, 'Inactive');
});

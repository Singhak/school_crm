const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const app = require('../../index');
const { Notice } = require('./notice-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const TEST_TAG = `TEST-602-${Date.now()}`;
const authToken = jwt.sign(
  { id: 'test-principal-602', role: 'principal', name: 'Test Principal 602' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

let server;
let baseUrl;
const createdNoticeIds = [];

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
  if (createdNoticeIds.length) {
    await Notice.deleteMany({ _id: { $in: createdNoticeIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1 & 2: Create Notice saves & empty Title/Message returns error without DB entry', async () => {
  const beforeCount = await Notice.countDocuments({ title: new RegExp(TEST_TAG) });

  const emptyTitleRes = await apiRequest('POST', '/api/notices', {
    title: '   ',
    message: 'School band rahega',
    className: 'All',
    priority: 'Important',
  });
  assert.equal(emptyTitleRes.status, 400);
  assert.equal(emptyTitleRes.json.success, false);
  assert.equal(emptyTitleRes.json.message, 'Title and message are required.');

  const emptyMsgRes = await apiRequest('POST', '/api/notices', {
    title: `${TEST_TAG} Holiday`,
    message: '',
    className: 'All',
    priority: 'Important',
  });
  assert.equal(emptyMsgRes.status, 400);
  assert.equal(emptyMsgRes.json.success, false);
  assert.equal(emptyMsgRes.json.message, 'Title and message are required.');

  const afterInvalidCount = await Notice.countDocuments({ title: new RegExp(TEST_TAG) });
  assert.equal(afterInvalidCount, beforeCount);

  const createImportant = await apiRequest('POST', '/api/notices', {
    title: `${TEST_TAG} Holiday`,
    message: 'School band rahega',
    className: 'All',
    priority: 'Important',
    publishDate: '2026-12-12',
    createdBy: 'Principal',
  });
  assert.equal(createImportant.status, 201);
  assert.equal(createImportant.json.success, true);
  assert.equal(createImportant.json.data.priority, 'Important');
  assert.equal(createImportant.json.data.status, 'Active');
  createdNoticeIds.push(createImportant.json.data._id);

  const createNormal = await apiRequest('POST', '/api/notices', {
    title: `${TEST_TAG} Exam`,
    message: 'Class 1 Exam Monday se hai',
    className: 'Class 1',
    priority: 'Normal',
    publishDate: '2026-12-15',
  });
  assert.equal(createNormal.status, 201);
  assert.equal(createNormal.json.success, true);
  createdNoticeIds.push(createNormal.json.data._id);

  const createClass2 = await apiRequest('POST', '/api/notices', {
    title: `${TEST_TAG} Class 2 Picnic`,
    message: 'Picnic notice',
    className: 'Class 2',
    priority: 'Normal',
  });
  assert.equal(createClass2.status, 201);
  createdNoticeIds.push(createClass2.json.data._id);
});

test('Test 3 & 4: Important Notice is on top & Class filter includes Class 1 + All', async () => {
  const listRes = await apiRequest('GET', '/api/notices?class=Class%201');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.json.success, true);

  const ours = listRes.json.data.filter((n) => n.title.startsWith(TEST_TAG));
  assert.equal(ours.length, 2);
  assert.equal(ours[0].priority, 'Important');
  assert.equal(ours[0].className, 'All');
  assert.equal(ours[1].priority, 'Normal');
  assert.equal(ours[1].className, 'Class 1');

  const priorityRes = await apiRequest('GET', '/api/notices?priority=Important');
  assert.equal(priorityRes.status, 200);
  const importantOurs = priorityRes.json.data.filter((n) => n.title.startsWith(TEST_TAG));
  assert.equal(importantOurs.length, 1);
  assert.equal(importantOurs[0].priority, 'Important');
});

test('Test 5: Get detail, Inactive update works, Delete is blocked (405)', async () => {
  const targetId = createdNoticeIds[1];

  const detailRes = await apiRequest('GET', `/api/notices/${targetId}`);
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.json.data.title, `${TEST_TAG} Exam`);

  const inactiveRes = await apiRequest('PUT', `/api/notices/${targetId}`, {
    status: 'Inactive',
  });
  assert.equal(inactiveRes.status, 200);
  assert.equal(inactiveRes.json.data.status, 'Inactive');

  const deleteRes = await apiRequest('DELETE', `/api/notices/${targetId}`);
  assert.equal(deleteRes.status, 405);
  assert.equal(deleteRes.json.success, false);
  assert.equal(deleteRes.json.error.code, 'DELETE_NOT_ALLOWED');

  const stillExists = await Notice.findById(targetId);
  assert.ok(stillExists);
  assert.equal(stillExists.status, 'Inactive');
});

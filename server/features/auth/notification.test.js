const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const express = require('express');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const { Notification } = require('./notification-model');
const { FcmToken } = require('./fcm-token-model');
const { Student } = require('../student/student-model');
const notificationRoutes = require('./notification-routes');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const authToken = jwt.sign(
  { id: 'test-principal-705', role: 'principal', name: 'Test Principal 705' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const MONGO_URI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  'mongodb://localhost:27018/school_crm';

let server;
let baseUrl;
let testStudentA;
let testUserId;

function requestJson(urlPath, { method = 'GET', body } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, baseUrl);
    const payload = body !== undefined ? JSON.stringify(body) : null;
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test.before(async () => {
  await mongoose.connect(MONGO_URI);
  const app = express();
  app.use(express.json());
  app.use('/api/notifications', notificationRoutes);

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  testUserId = new mongoose.Types.ObjectId();
  testStudentA = await Student.create({
    student_name: 'TEST-705 Student A',
    parent_name: 'Ramesh Kumar',
    mobile: '9876543210',
    class_name: 'Class 5',
    section: 'A',
    enquiryId: new mongoose.Types.ObjectId(),
    admission_no: `ADM-705-${Date.now()}`,
  });
});

test.after(async () => {
  if (testStudentA) {
    await Notification.deleteMany({ studentId: testStudentA._id });
    await Student.deleteOne({ _id: testStudentA._id });
  }
  await Notification.deleteMany({ userId: testUserId });
  await FcmToken.deleteMany({ userId: testUserId });
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1 & 2: In-App Notification shows unreadCount and Mark as Read reduces badge', async () => {
  const sendRes = await requestJson('/api/notifications/send', {
    method: 'POST',
    body: {
      type: 'Notice',
      channel: 'InApp',
      userId: String(testUserId),
      title: 'Fee Due',
      message: 'Please pay monthly fee before Friday.',
    },
  });

  assert.equal(sendRes.status, 201);
  assert.equal(sendRes.body.success, true);
  assert.equal(sendRes.body.message, 'Notification sent successfully.');
  const notifId = sendRes.body.data._id;

  const listRes = await requestJson(`/api/notifications?userId=${testUserId}`);
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.unreadCount, 1);
  assert.equal(listRes.body.data.length, 1);
  assert.equal(listRes.body.data[0].status, 'Sent');

  const markRes = await requestJson('/api/notifications/mark-read', {
    method: 'POST',
    body: { notificationId: notifId, userId: String(testUserId) },
  });
  assert.equal(markRes.status, 200);
  assert.equal(markRes.body.success, true);
  assert.equal(markRes.body.data.unreadCount, 0);

  const listAfter = await requestJson(`/api/notifications?userId=${testUserId}`);
  assert.equal(listAfter.body.unreadCount, 0);
  assert.equal(listAfter.body.data[0].status, 'Read');
});

test('Test 3 & 4: WhatsApp Notification creates DB entry and blocks duplicate same day', async () => {
  const waRes = await requestJson('/api/notifications/whatsapp', {
    method: 'POST',
    body: {
      type: 'FeesReminder',
      studentId: String(testStudentA._id),
      amount: '2500',
      dueDate: '20 Dec 2026',
    },
  });

  assert.equal(waRes.status, 201);
  assert.equal(waRes.body.success, true);
  assert.equal(waRes.body.message, 'Notification sent successfully.');
  assert.equal(waRes.body.data.channel, 'WhatsApp');
  assert.equal(waRes.body.data.status, 'Sent');

  // Duplicate same Type + Same Student + Same Day
  const dupRes = await requestJson('/api/notifications/whatsapp', {
    method: 'POST',
    body: {
      type: 'FeesReminder',
      studentId: String(testStudentA._id),
      amount: '2500',
      dueDate: '20 Dec 2026',
    },
  });

  assert.equal(dupRes.status, 409);
  assert.equal(dupRes.body.success, false);
  assert.equal(dupRes.body.message, 'Notification has already been sent.');

  const count = await Notification.countDocuments({
    studentId: testStudentA._id,
    type: 'FeesReminder',
  });
  assert.equal(count, 1);
});

test('SMS Fallback triggers when WhatsApp fails', async () => {
  const res = await requestJson('/api/notifications/whatsapp', {
    method: 'POST',
    body: {
      type: 'Absent',
      studentId: String(testStudentA._id),
      simulateWhatsAppFail: true,
    },
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.channel, 'SMS');
  assert.equal(res.body.data.status, 'Sent');
  assert.equal(res.body.summary.smsFallbackSent, 1);
});

test('Test 5: Bulk Max 50 enforced', async () => {
  const overLimitIds = Array.from({ length: 51 }, () => String(new mongoose.Types.ObjectId()));
  const res = await requestJson('/api/notifications/whatsapp', {
    method: 'POST',
    body: {
      type: 'Notice',
      studentIds: overLimitIds,
      customMessage: 'School closed tomorrow.',
    },
  });

  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, 'Cannot send more than 50 notifications at once.');
});

test('Test 6: FCM Token save works and FCM Push falls back to WhatsApp when FCM is not configured', async () => {
  const tokenRes = await requestJson('/api/notifications/fcm-token', {
    method: 'POST',
    body: {
      userId: String(testUserId),
      token: 'fcm-pwa-test-token-12345',
      deviceInfo: 'Chrome PWA',
      isPwa: true,
    },
  });

  assert.equal(tokenRes.status, 200);
  assert.equal(tokenRes.body.success, true);
  assert.equal(tokenRes.body.data.token, 'fcm-pwa-test-token-12345');

  const pushRes = await requestJson('/api/notifications/send', {
    method: 'POST',
    body: {
      type: 'Notice',
      channel: 'FCM',
      userId: String(testUserId),
      message: 'Test push',
    },
  });
  assert.equal(pushRes.status, 201);
  assert.equal(pushRes.body.success, true);
  assert.equal(pushRes.body.data.channel, 'WhatsApp');
});

test('Test 7 & 8: UI files use Standard English only and no big red banner', () => {
  const filesToCheck = [
    path.resolve(__dirname, '../../../client/src/components/BellIcon.jsx'),
    path.resolve(__dirname, '../../../client/src/components/NotificationDropdown.jsx'),
    path.resolve(__dirname, '../../../client/src/pages/NotificationHistory.jsx'),
  ];
  const bannedHinglish = /\b(chahiye|karo|nahi|ho gaya|bhejo|dikhe|mat karo|pls|plz)\b/i;

  for (const filePath of filesToCheck) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.equal(
      bannedHinglish.test(content),
      false,
      `Found banned Hinglish in ${path.basename(filePath)}`
    );
    assert.equal(
      content.includes('bg-red-600 text-white p-4') || content.includes('bg-red-500 text-white'),
      false,
      `Found big red banner in ${path.basename(filePath)}`
    );
  }
});

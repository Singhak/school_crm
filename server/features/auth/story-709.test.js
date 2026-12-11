const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execSync } = require('node:child_process');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const { User } = require('./user-model');
const { RefreshToken } = require('./refresh-token-model');
const { FcmToken } = require('./fcm-token-model');
const { Notification } = require('./notification-model');
const { Otp } = require('./otp-model');
const authRoutes = require('./auth-routes');
const notificationRoutes = require('./notification-routes');

const MONGO_URI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  'mongodb://localhost:27018/school_crm';
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

let server;
let baseUrl;
let app;

const TEST_MOBILE_PHONE = '9876543210';
const TEST_MOBILE_GOOGLE = '9876543211';
const TEST_EMAIL_GOOGLE = 'test-709@gmail.com';
const TEST_UID_PHONE = 'fb-uid-phone-709';
const TEST_UID_GOOGLE = 'fb-uid-google-709';

function requestJson(urlPath, { method = 'GET', body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, baseUrl);
    const payload = body !== undefined ? JSON.stringify(body) : null;
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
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
  await User.deleteMany({
    mobile: { $in: [TEST_MOBILE_PHONE, TEST_MOBILE_GOOGLE] },
  });
  await User.deleteMany({ email: TEST_EMAIL_GOOGLE });

  app = express();
  app.use(express.json());

  app.locals.firebaseVerifyIdToken = async (idToken) => {
    if (idToken === 'valid-phone-token') {
      return {
        uid: TEST_UID_PHONE,
        phone_number: `+91${TEST_MOBILE_PHONE}`,
        firebase: { sign_in_provider: 'phone' },
      };
    }
    if (idToken === 'valid-google-token') {
      return {
        uid: TEST_UID_GOOGLE,
        sub: 'google-sub-709',
        email: TEST_EMAIL_GOOGLE,
        name: 'Test Google User',
        firebase: { sign_in_provider: 'google.com' },
      };
    }
    throw new Error('Invalid or expired Firebase ID token');
  };

  app.use('/api/auth', authRoutes);
  app.use('/api/notifications', notificationRoutes);

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  const users = await User.find({
    $or: [
      { mobile: { $in: [TEST_MOBILE_PHONE, TEST_MOBILE_GOOGLE] } },
      { email: TEST_EMAIL_GOOGLE },
    ],
  }).select('_id');
  const userIds = users.map((u) => u._id);

  await RefreshToken.deleteMany({ userId: { $in: userIds } });
  await FcmToken.deleteMany({ userId: { $in: userIds } });
  await Notification.deleteMany({ userId: { $in: userIds } });
  await Otp.deleteMany({ mobile: { $in: [TEST_MOBILE_PHONE, TEST_MOBILE_GOOGLE] } });
  await User.deleteMany({ _id: { $in: userIds } });

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('Test 1: Firebase Phone OTP Login creates User with firebaseUid and issues 1h access + 30d refresh token', async () => {
  const res = await requestJson('/api/auth/firebase-verify', {
    method: 'POST',
    body: { idToken: 'valid-phone-token', deviceId: 'device-A' },
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(res.body.data.token);
  assert.ok(res.body.data.refreshToken);
  assert.equal(res.body.data.user.firebaseUid, TEST_UID_PHONE);
  assert.equal(res.body.data.user.mobile, TEST_MOBILE_PHONE);

  const decodedAccess = jwt.decode(res.body.data.token);
  const decodedRefresh = jwt.decode(res.body.data.refreshToken);
  assert.equal(decodedAccess.exp - decodedAccess.iat, 3600);
  assert.equal(decodedRefresh.exp - decodedRefresh.iat, 30 * 24 * 3600);
});

test('Test 2: Firebase Google Login prompts for mobile first time, then saves googleId + firebaseUid', async () => {
  const firstRes = await requestJson('/api/auth/firebase-verify', {
    method: 'POST',
    body: { idToken: 'valid-google-token', deviceId: 'device-A' },
  });

  assert.equal(firstRes.status, 200);
  assert.equal(firstRes.body.data.needsMobile, true);

  const secondRes = await requestJson('/api/auth/firebase-verify', {
    method: 'POST',
    body: {
      idToken: 'valid-google-token',
      mobile: TEST_MOBILE_GOOGLE,
      deviceId: 'device-A',
    },
  });

  assert.equal(secondRes.status, 200);
  assert.equal(secondRes.body.data.needsMobile, false);
  assert.ok(secondRes.body.data.token);
  assert.ok(secondRes.body.data.refreshToken);
  assert.equal(secondRes.body.data.user.firebaseUid, TEST_UID_GOOGLE);

  const dbUser = await User.findOne({ mobile: TEST_MOBILE_GOOGLE }).lean();
  assert.equal(dbUser.googleId, 'google-sub-709');
  assert.equal(dbUser.firebaseUid, TEST_UID_GOOGLE);
});

test('Test 3: Wrong / Expired Firebase Token is blocked with 401 and creates no User', async () => {
  const countBefore = await User.countDocuments();
  const res = await requestJson('/api/auth/firebase-verify', {
    method: 'POST',
    body: { idToken: 'expired-or-invalid-token' },
  });
  const countAfter = await User.countDocuments();

  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
  assert.equal(countAfter, countBefore);
});

test('Test 4, 4A, 4B, 4C: Silent Refresh rotates token, enforces deviceId, handles expiry, and revokes on logout', async () => {
  const loginRes = await requestJson('/api/auth/firebase-verify', {
    method: 'POST',
    body: { idToken: 'valid-phone-token', deviceId: 'device-1' },
  });
  const initialRefresh = loginRes.body.data.refreshToken;

  // Test 4B: Different device cannot use device-1 refresh token
  const wrongDeviceRes = await requestJson('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: initialRefresh, deviceId: 'device-2' },
  });
  assert.equal(wrongDeviceRes.status, 401);

  // Test 4: Same device silent refresh works and rotates token
  const refreshRes = await requestJson('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: initialRefresh, deviceId: 'device-1' },
  });
  assert.equal(refreshRes.status, 200);
  assert.ok(refreshRes.body.data.token);
  assert.ok(refreshRes.body.data.refreshToken);
  assert.notEqual(refreshRes.body.data.refreshToken, initialRefresh);

  // Old rotated token is now invalid
  const reuseOldRes = await requestJson('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: initialRefresh, deviceId: 'device-1' },
  });
  assert.equal(reuseOldRes.status, 401);

  // Test 4A: Expired refresh token returns 401
  const expiredJwt = jwt.sign(
    { id: loginRes.body.data.user.id, type: 'refresh', deviceId: 'device-1' },
    JWT_SECRET,
    { expiresIn: -10 }
  );
  const expiredRes = await requestJson('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: expiredJwt, deviceId: 'device-1' },
  });
  assert.equal(expiredRes.status, 401);

  // Test 4C: Logout revokes the active refresh token
  const newRefresh = refreshRes.body.data.refreshToken;
  const logoutRes = await requestJson('/api/auth/logout', {
    method: 'POST',
    body: { refreshToken: newRefresh },
  });
  assert.equal(logoutRes.status, 200);

  const afterLogoutRefresh = await requestJson('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: newRefresh, deviceId: 'device-1' },
  });
  assert.equal(afterLogoutRefresh.status, 401);
});

test('Test 5: WhatsApp OTP Fallback (703) works and issues 30d refresh token', async () => {
  const sendRes = await requestJson('/api/auth/send-otp', {
    method: 'POST',
    body: { mobile: TEST_MOBILE_PHONE },
  });
  assert.equal(sendRes.status, 200);
  assert.ok(sendRes.body.data.devOtp);

  const verifyRes = await requestJson('/api/auth/verify-otp', {
    method: 'POST',
    body: { mobile: TEST_MOBILE_PHONE, otp: sendRes.body.data.devOtp, deviceId: 'wa-device' },
  });
  assert.equal(verifyRes.status, 200);
  assert.ok(verifyRes.body.data.token);
  assert.ok(verifyRes.body.data.refreshToken);
});

test('Test 6: FCM Token Save stores multiple device tokens in User.fcmTokens without duplicates and exposes count in /me', async () => {
  const loginRes = await requestJson('/api/auth/firebase-verify', {
    method: 'POST',
    body: { idToken: 'valid-phone-token', deviceId: 'fcm-device' },
  });
  const token = loginRes.body.data.token;
  const userId = loginRes.body.data.user.id;

  const save1 = await requestJson('/api/notifications/fcm-token', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: { fcmToken: 'fcm-token-device-1', userId },
  });
  assert.equal(save1.status, 200);

  const save2 = await requestJson('/api/notifications/fcm-token', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: { fcmToken: 'fcm-token-device-2', userId },
  });
  assert.equal(save2.status, 200);

  // Duplicate token should not create 3rd entry
  await requestJson('/api/notifications/fcm-token', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: { fcmToken: 'fcm-token-device-1', userId },
  });

  const dbUser = await User.findById(userId).lean();
  assert.equal(dbUser.fcmTokens.length, 2);

  const meRes = await requestJson('/api/auth/me', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.data.fcmTokensCount, 2);
});

test('Test 7 & Test 8: FCM Push Send succeeds with channel FCM, and falls back to WhatsApp on failure', async () => {
  const user = await User.findOne({ mobile: TEST_MOBILE_PHONE }).lean();
  const jwt = require('jsonwebtoken');
  const staffToken = jwt.sign(
    { id: 'test-principal-709', role: 'principal', name: 'Test Principal 709' },
    process.env.JWT_SECRET || 'change-this-in-production',
    { expiresIn: '1h' }
  );

  // Test 7: Successful FCM send
  app.locals.fcmSender = async ({ token }) => `msg-id-${token}`;
  const pushRes = await requestJson('/api/notifications/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: {
      userId: String(user._id),
      type: 'FeesReminder',
      channel: 'FCM',
      title: 'Fee Reminder',
      message: 'Please pay pending school fee.',
    },
  });
  assert.equal(pushRes.status, 201);
  assert.equal(pushRes.body.data.channel, 'FCM');
  assert.equal(pushRes.body.data.status, 'Sent');

  // Test 8: FCM fails -> WhatsApp Fallback
  app.locals.fcmSender = async () => {
    throw new Error('messaging/registration-token-not-registered');
  };
  const fallbackRes = await requestJson('/api/notifications/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: {
      userId: String(user._id),
      type: 'FeesReminder',
      channel: 'FCM',
      title: 'Fee Reminder',
      message: 'Please pay pending school fee (fallback).',
    },
  });
  assert.equal(fallbackRes.status, 201);
  assert.equal(fallbackRes.body.data.channel, 'WhatsApp');
  assert.equal(fallbackRes.body.data.status, 'Sent');
});

test('Test 9, 10, 11: Private key not tracked in git, no Firestore school data, UI English only & no public/', async () => {
  const rootDir = path.resolve(__dirname, '../../..');

  // Test 9: No firebase private key JSON tracked in git
  const trackedFiles = execSync('git ls-files', { cwd: rootDir, encoding: 'utf8' });
  const trackedPrivateKeys = trackedFiles
    .split(/\r?\n/)
    .filter((f) => /firebase-adminsdk|serviceAccountKey/i.test(f));
  assert.equal(trackedPrivateKeys.length, 0);

  const gitignore = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');
  assert.ok(gitignore.includes('firebase-adminsdk'));

  // Test 10: No Firestore usage in server/
  const firebaseAdminCode = fs.readFileSync(
    path.join(rootDir, 'server/services/firebaseAdmin.js'),
    'utf8'
  );
  assert.equal(/firestore\(/i.test(firebaseAdminCode), false);

  // Test 11: Standard English UI, no banned Hinglish words in Login.jsx or FCMSetup.jsx
  const loginCode = fs.readFileSync(
    path.join(rootDir, 'client/src/pages/Login.jsx'),
    'utf8'
  );
  const fcmCode = fs.readFileSync(
    path.join(rootDir, 'client/src/components/FCMSetup.jsx'),
    'utf8'
  );
  const banned = /\b(chahiye|karo|nahi|ho gaya|bhejo|dikhe|mat karo|pls|plz)\b/i;
  assert.equal(banned.test(loginCode), false);
  assert.equal(banned.test(fcmCode), false);
  assert.equal(fs.existsSync(path.join(rootDir, 'client/public')), false);
});

const admin = require('firebase-admin');

let initialized = false;

function getFirebaseCredentials() {
  const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY || '';
  const privateKey = rawPrivateKey.replace(/\\n/g, '\n').trim();

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  return { projectId, clientEmail, privateKey };
}

function initFirebaseAdmin() {
  if (initialized || admin.apps.length > 0) {
    initialized = true;
    return admin.app();
  }

  const creds = getFirebaseCredentials();
  if (!creds) {
    return null;
  }

  const options = {
    credential: admin.credential.cert(creds),
  };

  const databaseURL = (process.env.FIREBASE_DATABASE_URL || '').trim();
  if (databaseURL) {
    options.databaseURL = databaseURL;
  }

  initialized = true;
  return admin.initializeApp(options);
}

function isFirebaseConfigured() {
  return Boolean(initFirebaseAdmin());
}

async function verifyIdToken(idToken) {
  const app = initFirebaseAdmin();
  if (!app) {
    const err = new Error('Firebase Admin is not configured.');
    err.code = 'FIREBASE_NOT_CONFIGURED';
    throw err;
  }
  return admin.auth(app).verifyIdToken(idToken);
}

async function sendFcmMessage({ token, title, body, data = {} }) {
  const app = initFirebaseAdmin();
  if (!app) {
    const err = new Error('Firebase Admin is not configured.');
    err.code = 'FIREBASE_NOT_CONFIGURED';
    throw err;
  }

  const message = {
    token,
    notification: {
      title: title || 'School CRM',
      body: body || '',
    },
    data: Object.fromEntries(
      Object.entries(data || {}).map(([k, v]) => [String(k), String(v ?? '')])
    ),
  };

  return admin.messaging(app).send(message);
}

module.exports = {
  admin,
  initFirebaseAdmin,
  isFirebaseConfigured,
  verifyIdToken,
  sendFcmMessage,
};

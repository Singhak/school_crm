const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();
const mongoose = require('mongoose');

async function up() {
  const uri =
    process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const db = mongoose.connection.db;
  const users = db.collection('users');

  const uidResult = await users.updateMany(
    { firebaseUid: { $exists: false } },
    { $set: { firebaseUid: '' } }
  );

  const fcmResult = await users.updateMany(
    { fcmTokens: { $exists: false } },
    { $set: { fcmTokens: [] } }
  );

  const loginResult = await users.updateMany(
    { lastLoginAt: { $exists: false } },
    { $set: { lastLoginAt: null } }
  );

  await users.createIndex({ firebaseUid: 1 });

  console.log(
    `Migration 027-add-firebaseUid-fcmTokens complete (firebaseUid: ${uidResult.modifiedCount || 0}, fcmTokens: ${fcmResult.modifiedCount || 0}, lastLoginAt: ${loginResult.modifiedCount || 0})`
  );
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 027 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

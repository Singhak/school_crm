const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();
const mongoose = require('mongoose');

async function up() {
  const uri =
    process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const db = mongoose.connection.db;
  const existingCollections = await db.listCollections().toArray();
  const names = existingCollections.map((c) => c.name);

  if (!names.includes('notifications')) {
    await db.createCollection('notifications');
  }

  const notifications = db.collection('notifications');
  await notifications.createIndex({ type: 1, refId: 1, studentId: 1, status: 1 });
  await notifications.createIndex({ sentAt: -1 });

  const notices = db.collection('notices');
  await notices.createIndex({ linkedId: 1, type: 1 });

  const homeworks = db.collection('homeworks');
  await homeworks.createIndex({ linkedId: 1, type: 1 });

  console.log('Migration 022-create-notification-and-corrections complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 022 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

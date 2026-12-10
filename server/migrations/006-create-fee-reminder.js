const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();
const mongoose = require('mongoose');

async function up() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const db = mongoose.connection.db;
  const existingCollections = await db.listCollections().toArray();
  const names = existingCollections.map((c) => c.name);

  if (!names.includes('fee_reminders')) {
    await db.createCollection('fee_reminders');
  }

  const feeReminders = db.collection('fee_reminders');
  await feeReminders.createIndex({ studentId: 1, sentAt: -1 });
  await feeReminders.createIndex({ sentAt: -1 });

  console.log('Migration 006-create-fee-reminder complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 006 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

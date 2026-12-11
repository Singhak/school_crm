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

  if (!names.includes('leads')) {
    await db.createCollection('leads');
  }
  if (!names.includes('schools')) {
    await db.createCollection('schools');
  }
  if (!names.includes('whatsapp_logs')) {
    await db.createCollection('whatsapp_logs');
  }

  const leads = db.collection('leads');
  await leads.createIndex({ status: 1, createdAt: -1 });
  await leads.createIndex({ mobile: 1 });

  const schools = db.collection('schools');
  await schools.createIndex({ principalMobile: 1 }, { unique: true });
  await schools.createIndex({ onboardingToken: 1 }, { unique: true });

  const whatsappLogs = db.collection('whatsapp_logs');
  await whatsappLogs.createIndex({ schoolId: 1, sentAt: -1 });

  console.log('Migration 022-create-lead-school complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 022 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

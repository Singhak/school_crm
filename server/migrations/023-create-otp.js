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

  if (!names.includes('otps')) {
    await db.createCollection('otps');
  }

  const otps = db.collection('otps');
  await otps.createIndex({ mobile: 1, purpose: 1, createdAt: -1 });
  await otps.createIndex({ expiresAt: 1 });

  console.log('Migration 023-create-otp complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 023 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

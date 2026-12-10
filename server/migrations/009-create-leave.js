const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();
const mongoose = require('mongoose');

async function up() {
  const uri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const db = mongoose.connection.db;
  const existingCollections = await db.listCollections().toArray();
  const names = existingCollections.map((c) => c.name);

  if (!names.includes('leaves')) {
    await db.createCollection('leaves');
  }

  const leaves = db.collection('leaves');
  await leaves.createIndex({ studentId: 1, fromDate: 1, toDate: 1 });
  await leaves.createIndex({ status: 1 });

  console.log('Migration 009-create-leave complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 009 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

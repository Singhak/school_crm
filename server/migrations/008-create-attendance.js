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

  if (!names.includes('attendances')) {
    await db.createCollection('attendances');
  }

  const attendances = db.collection('attendances');
  await attendances.createIndex({ studentId: 1, date: 1 }, { unique: true });
  await attendances.createIndex({ className: 1, date: 1 });

  console.log('Migration 008-create-attendance complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 008 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

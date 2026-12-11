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

  if (!names.includes('marks')) {
    await db.createCollection('marks');
  }

  const marks = db.collection('marks');
  await marks.createIndex({ examId: 1, studentId: 1, subject: 1 }, { unique: true });
  await marks.createIndex({ examId: 1, studentId: 1 });

  console.log('Migration 017-create-marks complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 017 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

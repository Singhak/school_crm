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

  if (!names.includes('exams')) {
    await db.createCollection('exams');
  }

  const exams = db.collection('exams');
  await exams.createIndex({ name: 1, className: 1, academicYear: 1 }, { unique: true });
  await exams.createIndex({ className: 1, academicYear: 1 });
  await exams.createIndex({ status: 1 });

  console.log('Migration 016-create-exam complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 016 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

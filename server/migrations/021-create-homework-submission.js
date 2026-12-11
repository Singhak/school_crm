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

  if (!names.includes('homework_submissions')) {
    await db.createCollection('homework_submissions');
  }

  const submissions = db.collection('homework_submissions');
  await submissions.createIndex({ homeworkId: 1, studentId: 1 }, { unique: true });
  await submissions.createIndex({ homeworkId: 1, status: 1, submittedAt: -1 });

  console.log('Migration 021-create-homework-submission complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 021 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

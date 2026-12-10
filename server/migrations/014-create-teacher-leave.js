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
  const collections = await db.listCollections({ name: 'teacher_leaves' }).toArray();
  if (collections.length === 0) {
    await db.createCollection('teacher_leaves');
  }

  const teacherLeaves = db.collection('teacher_leaves');
  await teacherLeaves.createIndex({ teacherId: 1, fromDate: 1, toDate: 1 });
  await teacherLeaves.createIndex({ status: 1 });

  console.log('Migration 014-create-teacher-leave complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 014 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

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
  const collections = await db.listCollections({ name: 'teacher_assigns' }).toArray();
  if (collections.length === 0) {
    await db.createCollection('teacher_assigns');
  }

  const assigns = db.collection('teacher_assigns');
  await assigns.createIndex({ teacherId: 1, day: 1, period: 1 }, { unique: true });
  await assigns.createIndex({ className: 1, day: 1, period: 1 }, { unique: true });
  await assigns.createIndex({ className: 1, day: 1 });
  await assigns.createIndex({ teacherId: 1 });

  console.log('Migration 012-create-teacher-assign complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 012 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

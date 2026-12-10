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
  const collections = await db.listCollections({ name: 'teacher_attendances' }).toArray();
  if (collections.length === 0) {
    await db.createCollection('teacher_attendances');
  }

  const attendances = db.collection('teacher_attendances');
  await attendances.createIndex({ teacherId: 1, date: 1 }, { unique: true });
  await attendances.createIndex({ date: 1 });

  console.log('Migration 013-create-teacher-attendance complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 013 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

require('dotenv').config();
const mongoose = require('mongoose');

async function up() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const db = mongoose.connection.db;
  const existingCollections = await db.listCollections().toArray();
  const names = existingCollections.map((c) => c.name);

  if (!names.includes('admissions')) {
    await db.createCollection('admissions');
  }
  if (!names.includes('students')) {
    await db.createCollection('students');
  }

  const admissions = db.collection('admissions');
  await admissions.createIndex({ admission_no: 1 }, { unique: true });
  await admissions.createIndex({ enquiryId: 1 }, { unique: true });
  await admissions.createIndex({ studentId: 1 });
  await admissions.createIndex({ class_name: 1, section: 1 });

  const students = db.collection('students');
  await students.createIndex({ admission_no: 1 }, { unique: true });
  await students.createIndex({ enquiryId: 1 }, { unique: true });
  await students.createIndex({ student_name: 1 });
  await students.createIndex({ mobile: 1 });
  await students.createIndex({ class_name: 1, section: 1 });

  console.log('Migration 003-create-admission-student complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 003 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

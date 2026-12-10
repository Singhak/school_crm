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
  const collections = await db.listCollections({ name: 'teachers' }).toArray();
  if (collections.length === 0) {
    await db.createCollection('teachers');
  }

  const teachers = db.collection('teachers');
  await teachers.createIndex({ mobile: 1 }, { unique: true });
  await teachers.createIndex({ status: 1 });
  await teachers.createIndex({ subjects: 1 });
  await teachers.createIndex({ name: 1 });

  console.log('Migration 011-create-teacher complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 011 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

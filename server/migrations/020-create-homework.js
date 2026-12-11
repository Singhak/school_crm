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

  if (!names.includes('homeworks')) {
    await db.createCollection('homeworks');
  }

  const homeworks = db.collection('homeworks');
  await homeworks.createIndex({ status: 1, dueDate: 1, created_at: -1 });
  await homeworks.createIndex({ className: 1, subject: 1 });

  console.log('Migration 020-create-homework complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 020 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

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

  if (!names.includes('notices')) {
    await db.createCollection('notices');
  }

  const notices = db.collection('notices');
  await notices.createIndex({ status: 1, priority: 1, publishDate: -1 });
  await notices.createIndex({ className: 1 });

  console.log('Migration 019-create-notice complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 019 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

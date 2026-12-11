const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();
const mongoose = require('mongoose');

async function up() {
  const uri =
    process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const db = mongoose.connection.db;
  const users = db.collection('users');

  // Add extraRoles: [] to existing users without deleting or altering existing user data
  const result = await users.updateMany(
    { extraRoles: { $exists: false } },
    { $set: { extraRoles: [] } }
  );

  await users.createIndex({ extraRoles: 1 });

  console.log(
    `Migration 026-add-extraRoles complete (updated: ${result.modifiedCount || 0})`
  );
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 026 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();
const mongoose = require('mongoose');

async function up(options = {}) {
  const uri =
    process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const db = mongoose.connection.db;
  const users = db.collection('users');

  // Mark legacy SchoolAdmin users for manual one-time migration without deleting any data
  const manualFlagResult = await users.updateMany(
    { role: 'SchoolAdmin' },
    {
      $set: {
        needsRoleMigration: true,
        legacyRole: 'SchoolAdmin',
      },
    }
  );

  // Optional auto-default mode (defaults to Principal) if explicitly requested
  let defaultMigratedCount = 0;
  if (options.applyDefault) {
    const defaultRole = options.defaultRole === 'Owner' ? 'Owner' : 'Principal';
    const autoResult = await users.updateMany(
      { role: 'SchoolAdmin' },
      {
        $set: {
          role: defaultRole,
          needsRoleMigration: false,
          legacyRole: 'SchoolAdmin',
          migratedAt: new Date(),
        },
      }
    );
    defaultMigratedCount = autoResult.modifiedCount || 0;
  }

  await users.createIndex({ role: 1, schoolId: 1 });

  console.log(
    `Migration 025-split-schooladmin-owner-principal complete (flagged: ${manualFlagResult.modifiedCount || 0}, defaulted: ${defaultMigratedCount})`
  );
  await mongoose.disconnect();
}

if (require.main === module) {
  const applyDefault = process.argv.includes('--apply-default');
  up({ applyDefault }).catch((err) => {
    console.error('Migration 025 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

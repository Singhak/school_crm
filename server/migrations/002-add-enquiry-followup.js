require('dotenv').config();
const mongoose = require('mongoose');

async function up() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
  await mongoose.connect(uri);

  const db = mongoose.connection.db;
  const enquiries = db.collection('enquiries');

  // Backfill new follow-up fields on existing documents without touching existing fields
  await enquiries.updateMany(
    { next_followup_date: { $exists: false } },
    { $set: { next_followup_date: null } }
  );
  await enquiries.updateMany(
    { followup_remark: { $exists: false } },
    { $set: { followup_remark: '' } }
  );

  // Indexes for list, status, and follow-up date filtering
  await enquiries.createIndex({ status: 1 });
  await enquiries.createIndex({ followup_date: 1 });
  await enquiries.createIndex({ next_followup_date: 1 });
  await enquiries.createIndex({ assigned_to: 1 });

  console.log('Migration 002-add-enquiry-followup complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 002 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

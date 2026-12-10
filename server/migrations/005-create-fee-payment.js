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

  if (!names.includes('fee_payments')) {
    await db.createCollection('fee_payments');
  }

  const feePayments = db.collection('fee_payments');
  await feePayments.createIndex({ receiptNo: 1 }, { unique: true });
  await feePayments.createIndex({ studentId: 1, paymentDate: -1 });

  console.log('Migration 005-create-fee-payment complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 005 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

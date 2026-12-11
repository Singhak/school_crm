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
  const marks = db.collection('marks');

  await marks.updateMany(
    { type: { $exists: false } },
    { $set: { type: 'original' } }
  );

  const indexes = await marks.indexes();
  const oldUnique = indexes.find(
    (idx) =>
      idx.name === 'examId_1_studentId_1_subject_1' &&
      idx.unique &&
      !idx.partialFilterExpression
  );
  if (oldUnique) {
    await marks.dropIndex('examId_1_studentId_1_subject_1');
  }

  await marks.createIndex(
    { examId: 1, studentId: 1, subject: 1 },
    { unique: true, partialFilterExpression: { type: 'original' } }
  );
  await marks.createIndex({ examId: 1, studentId: 1, type: 1 });
  await marks.createIndex({ linkedMarksId: 1 });

  console.log('Migration 018-add-marks-correction complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 018 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

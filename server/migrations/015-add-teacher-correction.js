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
  const teacherAttendances = db.collection('teacher_attendances');

  // Backfill type='original' on existing records without a type field
  await teacherAttendances.updateMany(
    { type: { $exists: false } },
    { $set: { type: 'original' } }
  );

  // Drop old unique index on { teacherId: 1, date: 1 } if it is not partial
  const indexes = await teacherAttendances.indexes();
  const oldUnique = indexes.find(
    (idx) => idx.name === 'teacherId_1_date_1' && idx.unique && !idx.partialFilterExpression
  );
  if (oldUnique) {
    await teacherAttendances.dropIndex('teacherId_1_date_1');
  }

  await teacherAttendances.createIndex(
    { teacherId: 1, date: 1 },
    { unique: true, partialFilterExpression: { type: 'original' } }
  );
  await teacherAttendances.createIndex({ teacherId: 1, date: 1, type: 1 });
  await teacherAttendances.createIndex({ linkedId: 1 });

  console.log('Migration 015-add-teacher-correction complete');
  await mongoose.disconnect();
}

if (require.main === module) {
  up().catch((err) => {
    console.error('Migration 015 failed:', err.message);
    process.exit(1);
  });
}

module.exports = { up };

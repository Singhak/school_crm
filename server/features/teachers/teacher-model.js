const mongoose = require('mongoose');

const TEACHER_STATUSES = ['Active', 'Inactive'];

const teacherSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Teacher Naam chahiye'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile chahiye'],
      unique: true,
      match: [/^\d{10}$/, 'Mobile 10 digit ka hona chahiye'],
      trim: true,
    },
    subjects: {
      type: [String],
      default: [],
    },
    qualification: {
      type: String,
      default: '',
      trim: true,
    },
    joiningDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: TEACHER_STATUSES,
      default: 'Active',
    },
    salary: {
      type: Number,
      default: null,
      min: [0, 'Salary negative nahi ho sakti'],
    },
  },
  {
    collection: 'teachers',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

const Teacher = mongoose.models.Teacher || mongoose.model('Teacher', teacherSchema);

module.exports = {
  Teacher,
  TEACHER_STATUSES,
};

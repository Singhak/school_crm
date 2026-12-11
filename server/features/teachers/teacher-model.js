const mongoose = require('mongoose');

const TEACHER_STATUSES = ['Active', 'Inactive'];

const teacherSchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Teacher name is required.'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required.'],
      unique: true,
      match: [/^\d{10}$/, 'Mobile number must be 10 digits.'],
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
      min: [0, 'Salary cannot be negative.'],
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

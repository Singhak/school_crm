const mongoose = require('mongoose');

const STUDENT_STATUSES = ['active', 'inactive'];
const STUDENT_GENDERS = ['Male', 'Female', 'Other'];

const studentSchema = new mongoose.Schema(
  {
    admission_no: {
      type: String,
      required: [true, 'Admission No chahiye'],
      unique: true,
      trim: true,
    },
    admissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admission',
      default: null,
    },
    enquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enquiry',
      required: [true, 'Enquiry ID chahiye'],
      unique: true,
    },
    student_name: {
      type: String,
      required: [true, 'Student Naam chahiye'],
      trim: true,
    },
    dob: {
      type: Date,
      default: null,
    },
    gender: {
      type: String,
      enum: [...STUDENT_GENDERS, ''],
      default: '',
    },
    mobile: {
      type: String,
      required: [true, 'Mobile chahiye'],
      match: [/^\d{10}$/, 'Mobile 10 digit ka hona chahiye'],
      trim: true,
    },
    parent_name: {
      type: String,
      required: [true, 'Parent Naam chahiye'],
      trim: true,
    },
    guardian_name: {
      type: String,
      default: '',
      trim: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    class_name: {
      type: String,
      required: [true, 'Class chahiye'],
      trim: true,
    },
    section: {
      type: String,
      required: [true, 'Section chahiye'],
      trim: true,
    },
    roll_no: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      default: '',
      trim: true,
    },
    blood_group: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: STUDENT_STATUSES,
      default: 'active',
    },
  },
  {
    collection: 'students',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

const Student = mongoose.models.Student || mongoose.model('Student', studentSchema);

module.exports = {
  Student,
  STUDENT_STATUSES,
  STUDENT_GENDERS,
};

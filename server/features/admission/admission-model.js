const mongoose = require('mongoose');

const ADMISSION_STATUSES = ['active', 'cancelled'];
const FEE_PLANS = ['Monthly', 'Quarterly', 'Half-Yearly', 'Annual', 'Full Year'];

const admissionSchema = new mongoose.Schema(
  {
    admission_no: {
      type: String,
      required: [true, 'Admission No chahiye'],
      unique: true,
      trim: true,
    },
    enquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enquiry',
      required: [true, 'Enquiry ID chahiye'],
      unique: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student ID chahiye'],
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
    admission_date: {
      type: Date,
      required: [true, 'Admission Date chahiye'],
      default: Date.now,
    },
    fee_plan: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ADMISSION_STATUSES,
      default: 'active',
    },
  },
  {
    collection: 'admissions',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

const Admission = mongoose.models.Admission || mongoose.model('Admission', admissionSchema);

module.exports = {
  Admission,
  ADMISSION_STATUSES,
  FEE_PLANS,
};

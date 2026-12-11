const mongoose = require('mongoose');

const ENQUIRY_SOURCES = ['Walk-in', 'Phone', 'WhatsApp', 'Website', 'Referral', 'Banner'];
const ENQUIRY_STATUSES = ['new', 'followup', 'visited', 'admitted', 'lost', 'rejected', 'not_interested'];
const LOST_REASONS = ['Fees Too High', 'Distance', 'No Seats Available', 'Joined Another School', 'No Response'];
const ENQUIRY_GENDERS = ['Male', 'Female', 'Other'];

const enquirySchema = new mongoose.Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
      index: true,
    },
    student_name: {
      type: String,
      required: [true, 'Student name is required.'],
      trim: true,
    },
    dob: {
      type: Date,
      default: null,
    },
    gender: {
      type: String,
      enum: [...ENQUIRY_GENDERS, ''],
      default: '',
    },
    class_seeking: {
      type: String,
      required: [true, 'Class seeking is required.'],
      trim: true,
    },
    parent_name: {
      type: String,
      required: [true, 'Parent name is required.'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required.'],
      match: [/^\d{10}$/, 'Mobile number must be 10 digits.'],
      trim: true,
    },
    whatsapp_no: {
      type: String,
      default: '',
      trim: true,
    },
    source: {
      type: String,
      required: [true, 'Source is required.'],
      enum: ENQUIRY_SOURCES,
    },
    previous_school: {
      type: String,
      default: '',
      trim: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    remark: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: 'new',
    },
    followup_date: {
      type: Date,
      default: null,
    },
    next_followup_date: {
      type: Date,
      default: null,
    },
    followup_remark: {
      type: String,
      default: '',
      trim: true,
    },
    lost_reason: {
      type: String,
      default: '',
      trim: true,
    },
    assigned_to: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    collection: 'enquiries',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);

module.exports = {
  Enquiry,
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  ENQUIRY_GENDERS,
  LOST_REASONS,
};

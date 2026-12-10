const mongoose = require('mongoose');

const ENQUIRY_SOURCES = ['Walk-in', 'Phone', 'WhatsApp', 'Website', 'Referral', 'Banner'];
const ENQUIRY_STATUSES = ['new', 'followup', 'visited', 'admitted', 'lost', 'rejected', 'not_interested'];
const LOST_REASONS = ['Fees Zyada', 'Distance', 'Seat Nahi', 'Dusre School Me Gaya', 'Phone Nahi Utha'];
const ENQUIRY_GENDERS = ['Male', 'Female', 'Other'];

const enquirySchema = new mongoose.Schema(
  {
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
      enum: [...ENQUIRY_GENDERS, ''],
      default: '',
    },
    class_seeking: {
      type: String,
      required: [true, 'Class Seeking chahiye'],
      trim: true,
    },
    parent_name: {
      type: String,
      required: [true, 'Parent Naam chahiye'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile chahiye'],
      match: [/^\d{10}$/, 'Mobile 10 digit ka hona chahiye'],
      trim: true,
    },
    whatsapp_no: {
      type: String,
      default: '',
      trim: true,
    },
    source: {
      type: String,
      required: [true, 'Source chahiye'],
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

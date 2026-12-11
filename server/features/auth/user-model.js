const mongoose = require('mongoose');

const USER_ROLES = ['SuperAdmin', 'SchoolAdmin', 'Teacher', 'Parent'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required.'],
      unique: true,
      trim: true,
      match: [/^\d{10}$/, 'Mobile number must be 10 digits.'],
    },
    email: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'SchoolAdmin',
    },
    passwordHash: {
      type: String,
      default: '',
    },
    googleId: {
      type: String,
      default: '',
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'users',
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);

module.exports = { User, USER_ROLES };

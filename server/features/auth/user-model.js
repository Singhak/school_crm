const mongoose = require('mongoose');

const CREATABLE_USER_ROLES = [
  'Owner',
  'Principal',
  'Teacher',
  'Accountant',
  'Receptionist',
  'Parent',
];

const EXTRA_ROLE_VALUES = [
  'Accountant',
  'Receptionist',
  'Teacher',
  'Principal',
  'Owner',
  'TimetableManager',
];

const USER_ROLES = [
  'SuperAdmin',
  ...CREATABLE_USER_ROLES,
  'SchoolAdmin', // Legacy role retained only for one-time migration
];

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
      default: 'Principal',
    },
    extraRoles: {
      type: [String],
      enum: EXTRA_ROLE_VALUES,
      default: [],
    },
    needsRoleMigration: {
      type: Boolean,
      default: false,
    },
    legacyRole: {
      type: String,
      default: '',
    },
    passwordHash: {
      type: String,
      default: '',
    },
    googleId: {
      type: String,
      default: '',
    },
    firebaseUid: {
      type: String,
      default: '',
      index: true,
    },
    fcmTokens: {
      type: [String],
      default: [],
    },
    lastLoginAt: {
      type: Date,
      default: null,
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

module.exports = { User, USER_ROLES, CREATABLE_USER_ROLES, EXTRA_ROLE_VALUES };

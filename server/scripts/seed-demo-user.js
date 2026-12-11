const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const { User } = require('../features/auth/user-model');
const { School } = require('../features/auth/school-model');

const DEMO_EMAIL = (process.env.DEMO_ADMIN_EMAIL || 'admin@school.com').trim().toLowerCase();
const rawMobile = String(process.env.DEMO_ADMIN_MOBILE || '9999999999').replace(/\D/g, '');
const DEMO_MOBILE = /^\d{10}$/.test(rawMobile) ? rawMobile : '9999999999';
const DEMO_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || 'admin123';

async function seedDemoUser() {
  await connectDB();

  let school = await School.findOne({ principalMobile: DEMO_MOBILE });
  if (!school) {
    school = await School.create({
      name: 'Demo Public School',
      city: 'Delhi',
      medium: 'English',
      totalStudents: 250,
      principalName: 'Demo Admin',
      principalMobile: DEMO_MOBILE,
      onboardingToken: `demo-${crypto.randomBytes(12).toString('hex')}`,
      onboardingTokenExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      onboardingComplete: true,
      onboardingStep: 4,
    });
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  let user = await User.findOne({
    $or: [{ mobile: DEMO_MOBILE }, { email: DEMO_EMAIL }],
  });

  if (!user) {
    user = await User.create({
      name: 'Demo Admin',
      mobile: DEMO_MOBILE,
      email: DEMO_EMAIL,
      role: 'Owner',
      extraRoles: ['Principal'],
      passwordHash,
      schoolId: school._id,
      isActive: true,
    });
  } else {
    user.email = DEMO_EMAIL;
    user.passwordHash = passwordHash;
    user.schoolId = user.schoolId || school._id;
    user.isActive = true;
    await user.save();
  }

  console.log('Demo login credential ready:');
  console.log(`  Email:    ${DEMO_EMAIL}`);
  console.log(`  Mobile:   ${DEMO_MOBILE}`);
  console.log(`  Password: ${DEMO_PASSWORD}`);
  console.log(`  Role:     ${user.role}`);
  process.exit(0);
}

seedDemoUser().catch((err) => {
  console.error('Failed to seed demo user:', err.message);
  process.exit(1);
});

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('./user-model');
const { School } = require('./school-model');
const { Otp } = require('./otp-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_BLOCK_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 3;

const DEMO_USER = {
  id: 'demo-admin-1',
  name: 'Admin',
  email: process.env.DEMO_ADMIN_EMAIL || 'admin@school.com',
  mobile: process.env.DEMO_ADMIN_MOBILE || '9999999999',
  password: process.env.DEMO_ADMIN_PASSWORD || 'admin123',
  role: 'admin',
};

function sendError(res, status, code, message) {
  return res.status(status).json({
    success: false,
    message,
    error: { code, message },
  });
}

function maskMobile(mobile) {
  const digits = String(mobile || '').trim();
  if (digits.length < 4) return '******';
  return `******${digits.slice(-4)}`;
}

function signAuthToken(userPayload) {
  return jwt.sign(
    {
      id: userPayload.id,
      name: userPayload.name,
      email: userPayload.email || '',
      mobile: userPayload.mobile || '',
      role: userPayload.role,
      schoolId: userPayload.schoolId || null,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function login(req, res) {
  const { email, mobile, password } = req.body || {};
  const identifier = String(email || mobile || '').trim().toLowerCase();
  const pwd = String(password || '');

  if (!identifier || !pwd) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Email or mobile number and password are required.'
    );
  }

  const matchesIdentifier =
    identifier === DEMO_USER.email.toLowerCase() || identifier === DEMO_USER.mobile;

  if (!matchesIdentifier || pwd !== DEMO_USER.password) {
    return sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid login credentials.');
  }

  const token = signAuthToken(DEMO_USER);

  return res.json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: {
        id: DEMO_USER.id,
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        mobile: DEMO_USER.mobile,
        role: DEMO_USER.role,
      },
      onboardingComplete: true,
      redirectTo: '/dashboard',
    },
  });
}

async function sendOtp(req, res) {
  try {
    const mobile = String((req.body && req.body.mobile) || '').trim();
    if (!/^\d{10}$/.test(mobile)) {
      return sendError(
        res,
        400,
        'INVALID_MOBILE',
        'Please enter a valid 10-digit mobile number.'
      );
    }

    const activeBlock = await Otp.findOne({
      mobile,
      purpose: 'Login',
      status: 'Blocked',
      blockedUntil: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (activeBlock) {
      return sendError(
        res,
        429,
        'OTP_BLOCKED',
        'Too many attempts. Please try again after 10 minutes.'
      );
    }

    await Otp.updateMany(
      { mobile, purpose: 'Login', status: 'Pending' },
      { $set: { status: 'Expired' } }
    );

    const otpCode = String(crypto.randomInt(100000, 1000000));
    const otpHash = await bcrypt.hash(otpCode, 10);

    await Otp.create({
      mobile,
      otpHash,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attempts: 0,
      purpose: 'Login',
      status: 'Pending',
    });

    const whatsappMessage = `Your School CRM OTP is ${otpCode}. It is valid for 5 minutes. Do not share it with anyone.`;
    console.log(`[WhatsApp OTP][Login] To: ${mobile} | ${whatsappMessage}`);

    return res.json({
      success: true,
      message: 'OTP sent to your mobile number.',
      data: {
        mobile,
        maskedMobile: maskMobile(mobile),
        expiresInSeconds: 300,
        ...(process.env.NODE_ENV !== 'production' ? { devOtp: otpCode } : {}),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to send OTP. Please try again.');
  }
}

async function verifyOtp(req, res) {
  try {
    const mobile = String((req.body && req.body.mobile) || '').trim();
    const otpStr = String((req.body && req.body.otp) || '').trim();

    if (!/^\d{10}$/.test(mobile)) {
      return sendError(
        res,
        400,
        'INVALID_MOBILE',
        'Please enter a valid 10-digit mobile number.'
      );
    }

    if (!/^\d{6}$/.test(otpStr)) {
      return sendError(res, 400, 'INVALID_OTP', 'Invalid OTP. Please try again.');
    }

    const activeBlock = await Otp.findOne({
      mobile,
      purpose: 'Login',
      status: 'Blocked',
      blockedUntil: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (activeBlock) {
      return sendError(
        res,
        429,
        'OTP_BLOCKED',
        'Too many attempts. Please try again after 10 minutes.'
      );
    }

    const otpRecord = await Otp.findOne({
      mobile,
      purpose: 'Login',
      status: 'Pending',
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return sendError(
        res,
        400,
        'OTP_NOT_FOUND',
        'No active OTP found. Please request a new OTP.'
      );
    }

    if (otpRecord.expiresAt.getTime() < Date.now()) {
      otpRecord.status = 'Expired';
      await otpRecord.save();
      return sendError(
        res,
        400,
        'OTP_EXPIRED',
        'OTP has expired. Please request a new OTP.'
      );
    }

    const isMatch = await bcrypt.compare(otpStr, otpRecord.otpHash);
    if (!isMatch) {
      otpRecord.attempts += 1;
      if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
        otpRecord.status = 'Blocked';
        otpRecord.blockedUntil = new Date(Date.now() + OTP_BLOCK_MS);
        await otpRecord.save();
        return sendError(
          res,
          429,
          'OTP_BLOCKED',
          'Too many attempts. Please try again after 10 minutes.'
        );
      }
      await otpRecord.save();
      return sendError(res, 400, 'INVALID_OTP', 'Invalid OTP. Please try again.');
    }

    otpRecord.status = 'Verified';
    await otpRecord.save();

    let user = await User.findOne({ mobile }).lean();
    let school = null;

    if (user && user.schoolId) {
      school = await School.findById(user.schoolId).lean();
    } else if (!user) {
      school = await School.findOne({ principalMobile: mobile }).lean();
      if (school) {
        const created = await User.create({
          name: school.principalName || 'School Admin',
          mobile,
          role: 'SchoolAdmin',
          schoolId: school._id,
          isActive: true,
        });
        user = created.toObject();
      }
    }

    if (!user) {
      const created = await User.create({
        name: mobile === DEMO_USER.mobile ? DEMO_USER.name : 'User',
        mobile,
        role: mobile === DEMO_USER.mobile ? 'SuperAdmin' : 'Parent',
        isActive: true,
      });
      user = created.toObject();
    }

    if (user.isActive === false) {
      return sendError(
        res,
        403,
        'ACCOUNT_INACTIVE',
        'Your account is inactive. Please contact your school administrator.'
      );
    }

    const onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
    const onboardingToken = !onboardingComplete && school ? school.onboardingToken : '';
    const redirectTo = onboardingComplete ? '/dashboard' : '/onboarding';

    const userPayload = {
      id: String(user._id),
      name: user.name,
      email: user.email || '',
      mobile: user.mobile,
      role: user.role,
      schoolId: user.schoolId ? String(user.schoolId) : null,
    };

    const token = signAuthToken(userPayload);

    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: userPayload,
        onboardingComplete,
        onboardingToken,
        redirectTo,
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to verify OTP. Please try again.');
  }
}

function logout(_req, res) {
  return res.json({
    success: true,
    message: 'Logged out successfully.',
    data: {},
  });
}

module.exports = { login, sendOtp, verifyOtp, logout, DEMO_USER };

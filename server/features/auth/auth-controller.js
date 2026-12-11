const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, CREATABLE_USER_ROLES } = require('./user-model');
const { School } = require('./school-model');
const { Otp } = require('./otp-model');
const { RefreshToken } = require('./refresh-token-model');
const firebaseAdmin = require('../../services/firebaseAdmin');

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

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function normalizeIndianMobile(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return '';
}

function getRequestDeviceId(req) {
  const bodyDevice = req.body && req.body.deviceId;
  const headerDevice = req.headers && req.headers['x-device-id'];
  return String(bodyDevice || headerDevice || '').trim().slice(0, 128);
}

function signAuthToken(userPayload) {
  return jwt.sign(
    {
      id: userPayload.id,
      name: userPayload.name,
      email: userPayload.email || '',
      mobile: userPayload.mobile || '',
      role: userPayload.role,
      extraRoles: Array.isArray(userPayload.extraRoles) ? userPayload.extraRoles : [],
      schoolId: userPayload.schoolId || null,
    },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
}

function signRefreshToken(userPayload, deviceId = '') {
  return jwt.sign(
    {
      id: userPayload.id,
      type: 'refresh',
      deviceId: deviceId || '',
      jti: crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'),
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

async function issueSessionTokens(userPayload, deviceId = '') {
  const token = signAuthToken(userPayload);
  const refreshToken = signRefreshToken(userPayload, deviceId);
  const mongoose = require('mongoose');
  if (mongoose.Types.ObjectId.isValid(userPayload.id)) {
    await RefreshToken.create({
      userId: userPayload.id,
      tokenHash: hashToken(refreshToken),
      deviceId: deviceId || '',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });
  }
  return { token, refreshToken };
}

function formatUserPayload(user) {
  const role = user.role;
  const extraRoles = Array.isArray(user.extraRoles) ? user.extraRoles : [];
  const fcmTokensCount = Array.isArray(user.fcmTokens) ? user.fcmTokens.length : 0;
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email || '',
    mobile: user.mobile || '',
    role,
    extraRoles,
    firebaseUid: user.firebaseUid || '',
    fcmTokensCount,
    needsRoleMigration: Boolean(user.needsRoleMigration || role === 'SchoolAdmin'),
    schoolId: user.schoolId ? String(user.schoolId) : null,
  };
}

function getRedirectForRole(role, onboardingComplete) {
  if (!onboardingComplete) return '/onboarding';
  if (role === 'SuperAdmin') return '/admin';
  if (role === 'Owner') return '/owner-dashboard';
  if (role === 'Principal') return '/principal-dashboard';
  if (role === 'Accountant') return '/accountant-dashboard';
  if (role === 'Receptionist') return '/receptionist-dashboard';
  if (role === 'Teacher') return '/teacher-dashboard';
  if (role === 'Parent') return '/parent-dashboard';
  return '/dashboard';
}

const DEMO_SWITCHABLE_ROLES = [
  'Owner',
  'Principal',
  'Teacher',
  'Accountant',
  'Receptionist',
  'Parent',
  'SuperAdmin',
];

const DEMO_ROLE_EMAILS = {
  Owner: 'owner@demo.com',
  Principal: 'principal@demo.com',
  Teacher: 'priya@demo.com',
  Accountant: 'accountant@demo.com',
  Receptionist: 'receptionist@demo.com',
  Parent: 'anil@demo.com',
};

function isDemoLoginEnabled() {
  return String(process.env.ENABLE_DEMO_LOGIN || '').trim().toLowerCase() !== 'false';
}

function isDemoAccount(user) {
  if (!user) return false;
  const email = String(user.email || '').trim().toLowerCase();
  const mobile = String(user.mobile || '').trim();
  const demoEmails = Object.values(DEMO_ROLE_EMAILS).map((e) => e.toLowerCase());
  return (
    user.id === DEMO_USER.id ||
    email === DEMO_USER.email.toLowerCase() ||
    mobile === DEMO_USER.mobile ||
    demoEmails.includes(email)
  );
}

async function findDemoUserForRole(targetRole) {
  const mappedEmail = DEMO_ROLE_EMAILS[targetRole];
  if (mappedEmail) {
    const byEmail = await User.findOne({ email: mappedEmail, isActive: { $ne: false } });
    if (byEmail) return byEmail;
  }
  return User.findOne({ role: targetRole, isActive: { $ne: false } }).sort({ createdAt: 1 });
}

async function login(req, res) {
  try {
    const { email, mobile, password, role: requestedRole } = req.body || {};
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

    // Check MongoDB user first if present
    const dbUser = await User.findOne({
      $or: [{ email: identifier }, { mobile: identifier }],
    });

    if (dbUser && dbUser.passwordHash) {
      if (dbUser.isActive === false) {
        return sendError(
          res,
          403,
          'ACCOUNT_INACTIVE',
          'Your account is inactive. Please contact your school administrator.'
        );
      }
      const isValid = await bcrypt.compare(pwd, dbUser.passwordHash);
      if (!isValid) {
        return sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid login credentials.');
      }

      if (
        requestedRole &&
        DEMO_SWITCHABLE_ROLES.includes(String(requestedRole).trim()) &&
        isDemoAccount(dbUser)
      ) {
        dbUser.role = String(requestedRole).trim();
        dbUser.extraRoles = [];
      }
      dbUser.lastLoginAt = new Date();
      await dbUser.save();

      const school = dbUser.schoolId ? await School.findById(dbUser.schoolId).lean() : null;
      const onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
      const onboardingToken = !onboardingComplete && school ? school.onboardingToken : '';
      const userPayload = formatUserPayload(dbUser);
      const deviceId = getRequestDeviceId(req);
      const { token, refreshToken } = await issueSessionTokens(userPayload, deviceId);

      return res.json({
        success: true,
        message: 'Login successful.',
        data: {
          token,
          refreshToken,
          user: userPayload,
          school: school
            ? {
                id: String(school._id),
                name: school.name,
                city: school.city,
                medium: school.medium,
                onboardingComplete: Boolean(school.onboardingComplete),
                onboardingStep: school.onboardingStep,
              }
            : null,
          onboardingComplete,
          onboardingToken,
          redirectTo: getRedirectForRole(dbUser.role, onboardingComplete),
        },
      });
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
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to log in. Please try again.');
  }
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

    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

    const onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
    const onboardingToken = !onboardingComplete && school ? school.onboardingToken : '';

    const userPayload = formatUserPayload(user);
    const deviceId = getRequestDeviceId(req);
    const { token, refreshToken } = await issueSessionTokens(userPayload, deviceId);

    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        refreshToken,
        user: userPayload,
        onboardingComplete,
        onboardingToken,
        redirectTo: getRedirectForRole(user.role, onboardingComplete),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to verify OTP. Please try again.');
  }
}

async function resolveGoogleProfile(body) {
  const { idToken, email, name, googleId } = body || {};
  if (idToken) {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(idToken))}`
    );
    if (!response.ok) {
      return { error: { status: 401, code: 'INVALID_GOOGLE_TOKEN', message: 'Invalid Google sign-in token.' } };
    }
    const payload = await response.json();
    const expectedClientId = process.env.GOOGLE_CLIENT_ID;
    if (expectedClientId && payload.aud !== expectedClientId) {
      return { error: { status: 401, code: 'INVALID_GOOGLE_TOKEN', message: 'Google client mismatch.' } };
    }
    return {
      googleId: String(payload.sub || ''),
      email: String(payload.email || '').trim().toLowerCase(),
      name: String(payload.name || '').trim() || String(payload.email || '').split('@')[0],
    };
  }

  if (process.env.NODE_ENV !== 'production' && email) {
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return { error: { status: 400, code: 'INVALID_EMAIL', message: 'Please enter a valid Google email address.' } };
    }
    const resolvedGoogleId =
      String(googleId || '').trim() ||
      `google-${crypto.createHash('sha256').update(normalizedEmail).digest('hex').slice(0, 16)}`;
    return {
      googleId: resolvedGoogleId,
      email: normalizedEmail,
      name: String(name || '').trim() || normalizedEmail.split('@')[0],
    };
  }

  return { error: { status: 400, code: 'GOOGLE_TOKEN_REQUIRED', message: 'Google authentication token is required.' } };
}

async function googleLogin(req, res) {
  try {
    const profile = await resolveGoogleProfile(req.body);
    if (profile.error) {
      return sendError(res, profile.error.status, profile.error.code, profile.error.message);
    }

    const { googleId, email, name } = profile;
    const rawMobile = String((req.body && req.body.mobile) || '').trim();

    let user = await User.findOne({ googleId });
    if (!user && email) {
      user = await User.findOne({ email });
    }

    if (user) {
      if (user.isActive === false) {
        return sendError(
          res,
          403,
          'ACCOUNT_INACTIVE',
          'Your account is inactive. Please contact your school administrator.'
        );
      }

      let changed = false;
      if (!user.googleId && googleId) {
        user.googleId = googleId;
        changed = true;
      }
      if (!user.email && email) {
        user.email = email;
        changed = true;
      }
      if (!user.name && name) {
        user.name = name;
        changed = true;
      }
      if (!user.mobile && rawMobile) {
        if (!/^\d{10}$/.test(rawMobile)) {
          return sendError(res, 400, 'INVALID_MOBILE', 'Please enter a valid 10-digit mobile number.');
        }
        user.mobile = rawMobile;
        changed = true;
      }
      if (changed) {
        await user.save();
      }

      if (!user.mobile) {
        return res.json({
          success: true,
          message: 'Mobile number is required to complete your profile.',
          data: {
            needsMobile: true,
            googleProfile: { googleId, email, name },
          },
        });
      }
    } else {
      if (!rawMobile) {
        return res.json({
          success: true,
          message: 'Mobile number is required to complete your profile.',
          data: {
            needsMobile: true,
            googleProfile: { googleId, email, name },
          },
        });
      }

      if (!/^\d{10}$/.test(rawMobile)) {
        return sendError(res, 400, 'INVALID_MOBILE', 'Please enter a valid 10-digit mobile number.');
      }

      const existingByMobile = await User.findOne({ mobile: rawMobile });
      if (existingByMobile) {
        if (existingByMobile.isActive === false) {
          return sendError(
            res,
            403,
            'ACCOUNT_INACTIVE',
            'Your account is inactive. Please contact your school administrator.'
          );
        }
        existingByMobile.googleId = googleId;
        if (!existingByMobile.email && email) existingByMobile.email = email;
        if (!existingByMobile.name && name) existingByMobile.name = name;
        await existingByMobile.save();
        user = existingByMobile;
      } else {
        const schoolByPrincipal = await School.findOne({ principalMobile: rawMobile }).lean();
        if (schoolByPrincipal) {
          user = await User.create({
            name: name || schoolByPrincipal.principalName || 'School Admin',
            mobile: rawMobile,
            email,
            googleId,
            role: 'SchoolAdmin',
            schoolId: schoolByPrincipal._id,
            isActive: true,
          });
        } else {
          user = await User.create({
            name: name || 'User',
            mobile: rawMobile,
            email,
            googleId,
            role: rawMobile === DEMO_USER.mobile ? 'SuperAdmin' : 'Parent',
            isActive: true,
          });
        }
      }
    }

    user.lastLoginAt = new Date();
    await user.save();

    const school = user.schoolId ? await School.findById(user.schoolId).lean() : null;
    const onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
    const onboardingToken = !onboardingComplete && school ? school.onboardingToken : '';

    const userPayload = formatUserPayload(user);
    const deviceId = getRequestDeviceId(req);
    const { token, refreshToken } = await issueSessionTokens(userPayload, deviceId);

    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        needsMobile: false,
        token,
        refreshToken,
        user: userPayload,
        school: school
          ? {
              id: String(school._id),
              name: school.name,
              city: school.city,
              medium: school.medium,
              onboardingComplete: Boolean(school.onboardingComplete),
              onboardingStep: school.onboardingStep,
            }
          : null,
        onboardingComplete,
        onboardingToken,
        redirectTo: getRedirectForRole(user.role, onboardingComplete),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to complete Google sign-in. Please try again.');
  }
}

async function resolveCurrentSession(req) {
  if (!req.user || !req.user.id) {
    return null;
  }

  if (req.user.id === DEMO_USER.id) {
    return {
      userPayload: {
        id: DEMO_USER.id,
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        mobile: DEMO_USER.mobile,
        role: 'SuperAdmin',
        extraRoles: [],
        schoolId: null,
      },
      school: null,
      onboardingComplete: true,
      onboardingToken: '',
    };
  }

  const user = await User.findById(req.user.id).lean();
  if (!user || user.isActive === false) {
    return null;
  }

  const school = user.schoolId
    ? await School.findById(user.schoolId)
        .select('name city medium totalStudents onboardingComplete onboardingStep onboardingToken')
        .lean()
    : null;

  const onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
  const onboardingToken = !onboardingComplete && school ? school.onboardingToken : '';

  return {
    userPayload: formatUserPayload(user),
    school: school
      ? {
          id: String(school._id),
          name: school.name,
          city: school.city,
          medium: school.medium,
          totalStudents: school.totalStudents,
          onboardingComplete: Boolean(school.onboardingComplete),
          onboardingStep: school.onboardingStep,
        }
      : null,
    onboardingComplete,
    onboardingToken,
  };
}

async function getMe(req, res) {
  try {
    const session = await resolveCurrentSession(req);
    if (!session) {
      return sendError(
        res,
        401,
        'INVALID_TOKEN',
        'Your session has expired. Please log in again.'
      );
    }

    return res.json({
      success: true,
      data: {
        user: session.userPayload,
        role: session.userPayload.role,
        extraRoles: session.userPayload.extraRoles || [],
        fcmTokensCount: session.userPayload.fcmTokensCount || 0,
        school: session.school,
        onboardingComplete: session.onboardingComplete,
        onboardingToken: session.onboardingToken,
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to fetch user profile.');
  }
}

async function getSession(req, res) {
  try {
    const session = await resolveCurrentSession(req);
    if (!session) {
      return sendError(
        res,
        401,
        'INVALID_TOKEN',
        'Your session has expired. Please log in again.'
      );
    }

    const token = signAuthToken(session.userPayload);
    const refreshToken = signRefreshToken(session.userPayload);

    return res.json({
      success: true,
      data: {
        authenticated: true,
        expiresIn: '7d',
        token,
        refreshToken,
        user: session.userPayload,
        role: session.userPayload.role,
        extraRoles: session.userPayload.extraRoles || [],
        school: session.school,
        onboardingComplete: session.onboardingComplete,
        onboardingToken: session.onboardingToken,
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to verify session.');
  }
}

async function logout(req, res) {
  try {
    const refreshToken = String(
      (req.body && req.body.refreshToken) || req.headers['x-refresh-token'] || ''
    ).trim();
    if (refreshToken) {
      await RefreshToken.updateOne(
        { tokenHash: hashToken(refreshToken), revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
  } catch {
    // Proceed with logout response even if DB revocation fails
  }
  return res.json({
    success: true,
    message: 'Logged out successfully.',
    data: {},
  });
}

async function firebaseVerify(req, res) {
  try {
    const { idToken, mobile: bodyMobile } = req.body || {};
    if (!idToken || typeof idToken !== 'string' || !idToken.trim()) {
      return sendError(
        res,
        401,
        'INVALID_FIREBASE_TOKEN',
        'Your session has expired. Please log in again.'
      );
    }

    const verifier =
      (req.app && req.app.locals && req.app.locals.firebaseVerifyIdToken) ||
      firebaseAdmin.verifyIdToken;

    let decodedToken;
    try {
      decodedToken = await verifier(idToken.trim());
    } catch {
      return sendError(
        res,
        401,
        'INVALID_FIREBASE_TOKEN',
        'Your session has expired. Please log in again.'
      );
    }

    if (!decodedToken || !decodedToken.uid) {
      return sendError(
        res,
        401,
        'INVALID_FIREBASE_TOKEN',
        'Your session has expired. Please log in again.'
      );
    }

    const firebaseUid = String(decodedToken.uid).trim();
    const tokenMobile = normalizeIndianMobile(decodedToken.phone_number);
    const rawBodyMobile = String(bodyMobile || '').trim();
    const email = String(decodedToken.email || '').trim().toLowerCase();
    const name = String(decodedToken.name || '').trim();
    const signInProvider =
      (decodedToken.firebase && decodedToken.firebase.sign_in_provider) || '';
    const googleId =
      signInProvider === 'google.com' && decodedToken.sub
        ? String(decodedToken.sub)
        : '';

    let user = await User.findOne({ firebaseUid });
    if (!user && tokenMobile) {
      user = await User.findOne({ mobile: tokenMobile });
    }
    if (!user && email) {
      user = await User.findOne({ email });
    }

    if (user) {
      if (user.isActive === false) {
        return sendError(
          res,
          403,
          'ACCOUNT_INACTIVE',
          'Your account is inactive. Please contact your school administrator.'
        );
      }

      if (!user.firebaseUid) user.firebaseUid = firebaseUid;
      if (!user.googleId && googleId) user.googleId = googleId;
      if (!user.email && email) user.email = email;
      if (!user.name && name) user.name = name;

      if (!user.mobile) {
        const candidateMobile = tokenMobile || rawBodyMobile;
        if (!candidateMobile) {
          return res.json({
            success: true,
            message: 'Mobile number is required to complete your profile.',
            data: {
              needsMobile: true,
              firebaseProfile: { firebaseUid, email, name },
            },
          });
        }
        if (!/^\d{10}$/.test(candidateMobile)) {
          return sendError(
            res,
            400,
            'INVALID_MOBILE',
            'Please enter a valid 10-digit mobile number.'
          );
        }
        user.mobile = candidateMobile;
      }

      user.lastLoginAt = new Date();
      await user.save();
    } else {
      const resolvedMobile = tokenMobile || rawBodyMobile;
      if (!resolvedMobile) {
        return res.json({
          success: true,
          message: 'Mobile number is required to complete your profile.',
          data: {
            needsMobile: true,
            firebaseProfile: { firebaseUid, email, name },
          },
        });
      }

      if (!/^\d{10}$/.test(resolvedMobile)) {
        return sendError(
          res,
          400,
          'INVALID_MOBILE',
          'Please enter a valid 10-digit mobile number.'
        );
      }

      const existingByMobile = await User.findOne({ mobile: resolvedMobile });
      if (existingByMobile) {
        if (existingByMobile.isActive === false) {
          return sendError(
            res,
            403,
            'ACCOUNT_INACTIVE',
            'Your account is inactive. Please contact your school administrator.'
          );
        }
        existingByMobile.firebaseUid = firebaseUid;
        if (!existingByMobile.googleId && googleId) existingByMobile.googleId = googleId;
        if (!existingByMobile.email && email) existingByMobile.email = email;
        if (!existingByMobile.name && name) existingByMobile.name = name;
        existingByMobile.lastLoginAt = new Date();
        await existingByMobile.save();
        user = existingByMobile;
      } else {
        const schoolByPrincipal = await School.findOne({ principalMobile: resolvedMobile }).lean();
        if (schoolByPrincipal) {
          user = await User.create({
            name: name || schoolByPrincipal.principalName || 'Owner',
            mobile: resolvedMobile,
            email,
            googleId,
            firebaseUid,
            role: 'Owner',
            schoolId: schoolByPrincipal._id,
            isActive: true,
            lastLoginAt: new Date(),
          });
        } else {
          user = await User.create({
            name: name || (resolvedMobile === DEMO_USER.mobile ? DEMO_USER.name : 'Parent'),
            mobile: resolvedMobile,
            email,
            googleId,
            firebaseUid,
            role: resolvedMobile === DEMO_USER.mobile ? 'SuperAdmin' : 'Parent',
            isActive: true,
            lastLoginAt: new Date(),
          });
        }
      }
    }

    const school = user.schoolId ? await School.findById(user.schoolId).lean() : null;
    const onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
    const onboardingToken = !onboardingComplete && school ? school.onboardingToken : '';

    const userPayload = formatUserPayload(user);
    const deviceId = getRequestDeviceId(req);
    const { token, refreshToken } = await issueSessionTokens(userPayload, deviceId);

    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        needsMobile: false,
        token,
        refreshToken,
        user: userPayload,
        school: school
          ? {
              id: String(school._id),
              name: school.name,
              city: school.city,
              medium: school.medium,
              onboardingComplete: Boolean(school.onboardingComplete),
              onboardingStep: school.onboardingStep,
            }
          : null,
        onboardingComplete,
        onboardingToken,
        redirectTo: getRedirectForRole(user.role, onboardingComplete),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to verify authentication. Please try again.');
  }
}

async function refreshAccessToken(req, res) {
  try {
    const refreshToken = String((req.body && req.body.refreshToken) || '').trim();
    const deviceId = getRequestDeviceId(req);

    if (!refreshToken) {
      return sendError(
        res,
        401,
        'REFRESH_TOKEN_REQUIRED',
        'Session expired. Please verify OTP.'
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, JWT_SECRET);
    } catch {
      return sendError(
        res,
        401,
        'REFRESH_TOKEN_EXPIRED',
        'Session expired. Please verify OTP.'
      );
    }

    if (!decoded || decoded.type !== 'refresh' || !decoded.id) {
      return sendError(
        res,
        401,
        'INVALID_REFRESH_TOKEN',
        'Session expired. Please verify OTP.'
      );
    }

    const stored = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) });
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
      return sendError(
        res,
        401,
        'REFRESH_TOKEN_EXPIRED',
        'Session expired. Please verify OTP.'
      );
    }

    if (stored.deviceId && stored.deviceId !== deviceId) {
      return sendError(
        res,
        401,
        'DEVICE_MISMATCH',
        'New device detected. Please verify OTP.'
      );
    }

    const user = await User.findById(stored.userId).lean();
    if (!user || user.isActive === false) {
      return sendError(
        res,
        401,
        'INVALID_TOKEN',
        'Your session has expired. Please log in again.'
      );
    }

    stored.revokedAt = new Date();
    await stored.save();

    const userPayload = formatUserPayload(user);
    const rotated = await issueSessionTokens(userPayload, stored.deviceId || deviceId);

    return res.json({
      success: true,
      message: 'Session refreshed successfully.',
      data: {
        token: rotated.token,
        refreshToken: rotated.refreshToken,
        user: userPayload,
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to refresh session. Please try again.');
  }
}

function getCreatableRoles(_req, res) {
  return res.json({
    success: true,
    data: {
      roles: CREATABLE_USER_ROLES,
    },
  });
}

async function migrateRole(req, res) {
  try {
    const requesterRole = String((req.user && req.user.role) || '').trim();
    const requesterId = String((req.user && req.user.id) || '').trim();
    const { userId, targetRole } = req.body || {};

    const normalizedTarget = String(targetRole || '').trim();
    if (!['Owner', 'Principal'].includes(normalizedTarget)) {
      return sendError(
        res,
        400,
        'INVALID_TARGET_ROLE',
        'Target role must be either Owner or Principal.'
      );
    }

    const targetUserId = userId ? String(userId).trim() : requesterId;
    const isSelf = targetUserId === requesterId;

    // Only Owner can migrate school users, or an unmigrated SchoolAdmin can migrate themselves once
    const isOwner = requesterRole === 'Owner';
    const isUnmigratedSchoolAdminSelf = requesterRole === 'SchoolAdmin' && isSelf;

    if (!isOwner && !isUnmigratedSchoolAdminSelf) {
      return sendError(
        res,
        403,
        'FORBIDDEN',
        'You do not have permission to perform this action.'
      );
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (
      isOwner &&
      !isSelf &&
      req.user.schoolId &&
      user.schoolId &&
      String(user.schoolId) !== String(req.user.schoolId)
    ) {
      return sendError(
        res,
        403,
        'FORBIDDEN',
        'You do not have permission to perform this action.'
      );
    }

    user.legacyRole = user.legacyRole || user.role;
    user.role = normalizedTarget;
    user.needsRoleMigration = false;
    await user.save();

    const school = user.schoolId ? await School.findById(user.schoolId).lean() : null;
    const onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
    const userPayload = formatUserPayload(user);
    const token = signAuthToken(userPayload);
    const refreshToken = signRefreshToken(userPayload);

    return res.json({
      success: true,
      message: `Role updated to ${normalizedTarget} successfully.`,
      data: {
        user: userPayload,
        role: userPayload.role,
        token,
        refreshToken,
        redirectTo: getRedirectForRole(userPayload.role, onboardingComplete),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to migrate user role. Please try again.');
  }
}

async function demoStatus(_req, res) {
  return res.json({
    success: true,
    data: { enabled: isDemoLoginEnabled() },
  });
}

async function demoLogin(req, res) {
  try {
    if (!isDemoLoginEnabled()) {
      return sendError(
        res,
        403,
        'DEMO_LOGIN_DISABLED',
        'Demo login is disabled in production.'
      );
    }

    const targetRole = String((req.body && req.body.role) || 'Owner').trim();
    if (!DEMO_SWITCHABLE_ROLES.includes(targetRole)) {
      return sendError(res, 400, 'INVALID_ROLE', 'Invalid demo role selected.');
    }

    const dbUser = await findDemoUserForRole(targetRole);
    let userPayload;
    let schoolPayload = null;
    let onboardingComplete = true;

    if (dbUser) {
      const school = dbUser.schoolId ? await School.findById(dbUser.schoolId).lean() : null;
      onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
      schoolPayload = school
        ? {
            id: String(school._id),
            name: school.name,
            city: school.city,
            medium: school.medium,
            onboardingComplete: Boolean(school.onboardingComplete),
          }
        : null;
      userPayload = formatUserPayload(dbUser);
    } else if (targetRole === 'SuperAdmin') {
      userPayload = { ...DEMO_USER, role: 'SuperAdmin', extraRoles: [], schoolId: null };
    } else {
      return sendError(
        res,
        404,
        'DEMO_USER_NOT_FOUND',
        `No demo user found for role ${targetRole}. Please run demo seed.`
      );
    }

    const deviceId = getRequestDeviceId(req);
    const { token, refreshToken } = await issueSessionTokens(userPayload, deviceId);

    return res.json({
      success: true,
      message: `Logged in as ${userPayload.name} (${userPayload.role}).`,
      data: {
        token,
        refreshToken,
        user: userPayload,
        role: userPayload.role,
        school: schoolPayload,
        onboardingComplete,
        redirectTo: getRedirectForRole(userPayload.role, onboardingComplete),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to complete demo login. Please try again.');
  }
}

async function demoSwitchRole(req, res) {
  try {
    if (!isDemoLoginEnabled()) {
      return sendError(res, 403, 'DEMO_LOGIN_DISABLED', 'Demo login is disabled in production.');
    }

    if (!isDemoAccount(req.user)) {
      return sendError(
        res,
        403,
        'FORBIDDEN',
        'Role switching is only available for demo accounts.'
      );
    }

    const targetRole = String((req.body && req.body.role) || '').trim();
    if (!DEMO_SWITCHABLE_ROLES.includes(targetRole)) {
      return sendError(res, 400, 'INVALID_ROLE', 'Invalid role selected.');
    }

    const dbUser = await findDemoUserForRole(targetRole);
    let userPayload;
    let schoolPayload = null;
    let onboardingComplete = true;

    if (dbUser) {
      const school = dbUser.schoolId ? await School.findById(dbUser.schoolId).lean() : null;
      onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
      schoolPayload = school
        ? {
            id: String(school._id),
            name: school.name,
            city: school.city,
            medium: school.medium,
            onboardingComplete: Boolean(school.onboardingComplete),
          }
        : null;
      userPayload = formatUserPayload(dbUser);
    } else {
      userPayload = {
        ...DEMO_USER,
        role: targetRole,
        extraRoles: [],
        schoolId: null,
      };
    }

    const deviceId = getRequestDeviceId(req);
    const { token, refreshToken } = await issueSessionTokens(userPayload, deviceId);

    return res.json({
      success: true,
      message: `Switched demo role to ${userPayload.name} (${userPayload.role}).`,
      data: {
        token,
        refreshToken,
        user: userPayload,
        role: userPayload.role,
        school: schoolPayload,
        redirectTo: getRedirectForRole(userPayload.role, onboardingComplete),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to switch role. Please try again.');
  }
}

module.exports = {
  login,
  demoLogin,
  demoStatus,
  demoSwitchRole,
  sendOtp,
  verifyOtp,
  googleLogin,
  firebaseVerify,
  refreshAccessToken,
  getMe,
  getSession,
  logout,
  getCreatableRoles,
  migrateRole,
  formatUserPayload,
  DEMO_USER,
};

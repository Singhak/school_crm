const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, CREATABLE_USER_ROLES } = require('./user-model');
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
      extraRoles: Array.isArray(userPayload.extraRoles) ? userPayload.extraRoles : [],
      schoolId: userPayload.schoolId || null,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function signRefreshToken(userPayload) {
  return jwt.sign(
    {
      id: userPayload.id,
      type: 'refresh',
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

function formatUserPayload(user) {
  const role = user.role;
  const extraRoles = Array.isArray(user.extraRoles) ? user.extraRoles : [];
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email || '',
    mobile: user.mobile || '',
    role,
    extraRoles,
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

    const userPayload = formatUserPayload(user);
    const token = signAuthToken(userPayload);
    const refreshToken = signRefreshToken(userPayload);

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

    const school = user.schoolId ? await School.findById(user.schoolId).lean() : null;
    const onboardingComplete = school ? Boolean(school.onboardingComplete) : true;
    const onboardingToken = !onboardingComplete && school ? school.onboardingToken : '';

    const userPayload = formatUserPayload(user);
    const token = signAuthToken(userPayload);
    const refreshToken = signRefreshToken(userPayload);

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

function logout(_req, res) {
  return res.json({
    success: true,
    message: 'Logged out successfully.',
    data: {},
  });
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

module.exports = {
  login,
  sendOtp,
  verifyOtp,
  googleLogin,
  getMe,
  getSession,
  logout,
  getCreatableRoles,
  migrateRole,
  formatUserPayload,
  DEMO_USER,
};

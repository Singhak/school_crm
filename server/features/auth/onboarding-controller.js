const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { School, SCHOOL_MEDIUMS } = require('./school-model');
const { User } = require('./user-model');
const { Otp } = require('./otp-model');
const { WhatsAppLog } = require('./whatsapp-log-model');
const { Enquiry } = require('../enquiry/enquiry-model');
const { Student } = require('../student/student-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_BLOCK_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 3;

const ALLOWED_CLASSES = Array.from({ length: 12 }, (_, idx) => `Class ${idx + 1}`);

function normalizeMobile(value) {
  return String(value || '').replace(/\D/g, '').trim();
}

function maskMobile(mobile) {
  const digits = normalizeMobile(mobile);
  if (digits.length < 4) return '******';
  return `******${digits.slice(-4)}`;
}

function getProgressPercent(step, isComplete) {
  if (isComplete) return 100;
  const clamped = Math.min(Math.max(Number(step) || 1, 1), 4);
  return clamped * 25;
}

function sendError(res, status, code, message) {
  return res.status(status).json({
    success: false,
    message,
    error: { code, message },
  });
}

function sanitizeSchool(school) {
  return {
    _id: school._id,
    name: school.name,
    city: school.city || '',
    medium: school.medium || 'English',
    totalStudents: school.totalStudents || 0,
    principalName: school.principalName || '',
    principalMobile: school.principalMobile || '',
    maskedMobile: maskMobile(school.principalMobile),
    onboardingStep: school.onboardingStep || 1,
    onboardingComplete: Boolean(school.onboardingComplete),
    otpVerified: Boolean(school.otpVerified),
    classes: Array.isArray(school.classes) ? school.classes : [],
    teacherInvites: Array.isArray(school.teacherInvites) ? school.teacherInvites : [],
    importedStudentsCount: Number(school.importedStudentsCount || 0),
    adminAccount: school.adminAccount || null,
  };
}

async function resolveSchoolByToken(token, res) {
  const trimmed = String(token || '').trim();
  if (!trimmed) {
    sendError(res, 400, 'MISSING_TOKEN', 'Onboarding token is required.');
    return null;
  }

  const school = await School.findOne({ onboardingToken: trimmed }).lean();
  if (!school) {
    sendError(res, 404, 'INVALID_TOKEN', 'Invalid onboarding link. Please contact support.');
    return null;
  }

  if (
    !school.onboardingComplete &&
    school.onboardingTokenExpiry &&
    new Date(school.onboardingTokenExpiry).getTime() < Date.now()
  ) {
    sendError(
      res,
      410,
      'TOKEN_EXPIRED',
      'This onboarding link has expired. Please contact support.'
    );
    return null;
  }

  return school;
}

async function getOnboarding(req, res) {
  try {
    const token = req.query.token;
    const school = await resolveSchoolByToken(token, res);
    if (!school) return;

    const step = school.onboardingStep || 1;
    const complete = Boolean(school.onboardingComplete);

    return res.json({
      success: true,
      data: {
        school: sanitizeSchool(school),
        otpVerified: Boolean(school.otpVerified),
        onboardingStep: step,
        onboardingComplete: complete,
        progress: getProgressPercent(step, complete),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to load onboarding details.');
  }
}

async function sendOnboardingOtp(req, res) {
  try {
    const { token } = req.body || {};
    const school = await resolveSchoolByToken(token, res);
    if (!school) return;

    if (school.onboardingComplete) {
      return res.json({
        success: true,
        message: 'Onboarding is already complete.',
        data: { onboardingComplete: true },
      });
    }

    const mobile = school.principalMobile;
    const latestBlocked = await Otp.findOne({
      mobile,
      purpose: 'Onboarding',
      status: 'Blocked',
      blockedUntil: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (latestBlocked) {
      return sendError(
        res,
        429,
        'OTP_BLOCKED',
        'Too many failed attempts. Please try again after 10 minutes.'
      );
    }

    await Otp.updateMany(
      { mobile, purpose: 'Onboarding', status: 'Pending' },
      { $set: { status: 'Expired' } }
    );

    const otpCode = String(crypto.randomInt(100000, 1000000));
    const otpHash = await bcrypt.hash(otpCode, 10);

    await Otp.create({
      mobile,
      otpHash,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attempts: 0,
      purpose: 'Onboarding',
      status: 'Pending',
    });

    await WhatsAppLog.create({
      schoolId: school._id,
      mobile,
      message: `Your School CRM OTP is ${otpCode}. It is valid for 5 minutes. Do not share it with anyone.`,
      status: 'Sent',
      sentAt: new Date(),
    });

    return res.json({
      success: true,
      message: 'OTP sent successfully.',
      data: {
        maskedMobile: maskMobile(mobile),
        expiresInSeconds: 300,
        ...(process.env.NODE_ENV !== 'production' ? { devOtp: otpCode } : {}),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to send OTP. Please try again.');
  }
}

async function verifyOnboardingOtp(req, res) {
  try {
    const { token, otp } = req.body || {};
    const school = await resolveSchoolByToken(token, res);
    if (!school) return;

    if (school.onboardingComplete) {
      return res.json({
        success: true,
        message: 'Onboarding is already complete.',
        data: { onboardingComplete: true, otpVerified: true },
      });
    }

    const otpStr = String(otp || '').trim();
    if (!/^\d{6}$/.test(otpStr)) {
      return sendError(res, 400, 'INVALID_OTP', 'Please enter a valid 6-digit OTP.');
    }

    const mobile = school.principalMobile;
    const blockedRecord = await Otp.findOne({
      mobile,
      purpose: 'Onboarding',
      status: 'Blocked',
      blockedUntil: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (blockedRecord) {
      return sendError(
        res,
        429,
        'OTP_BLOCKED',
        'Too many failed attempts. Please try again after 10 minutes.'
      );
    }

    const otpRecord = await Otp.findOne({
      mobile,
      purpose: 'Onboarding',
      status: 'Pending',
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return sendError(res, 400, 'OTP_NOT_FOUND', 'No active OTP found. Please request a new OTP.');
    }

    if (otpRecord.expiresAt.getTime() < Date.now()) {
      otpRecord.status = 'Expired';
      await otpRecord.save();
      return sendError(res, 400, 'OTP_EXPIRED', 'OTP has expired. Please request a new OTP.');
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
          'Too many failed attempts. Please try again after 10 minutes.'
        );
      }
      await otpRecord.save();
      return sendError(res, 400, 'INVALID_OTP', 'Invalid OTP. Please try again.');
    }

    otpRecord.status = 'Verified';
    await otpRecord.save();

    await School.collection.updateOne(
      { _id: school._id },
      { $set: { otpVerified: true, updatedAt: new Date() } }
    );

    const step = school.onboardingStep || 1;
    return res.json({
      success: true,
      message: 'OTP verified successfully.',
      data: {
        otpVerified: true,
        onboardingStep: step,
        progress: getProgressPercent(step, false),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to verify OTP. Please try again.');
  }
}

async function saveStep1(req, res) {
  try {
    const { token, name, city, medium, totalStudents } = req.body || {};
    const school = await resolveSchoolByToken(token, res);
    if (!school) return;

    if (!school.otpVerified) {
      return sendError(res, 403, 'OTP_REQUIRED', 'Please verify OTP before continuing.');
    }

    const trimmedName = String(name || '').trim();
    const trimmedCity = String(city || '').trim();
    const trimmedMedium = String(medium || '').trim();
    const parsedStudents = Number(totalStudents);

    if (!trimmedName || !trimmedCity) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'School name and city are required.');
    }
    if (!SCHOOL_MEDIUMS.includes(trimmedMedium)) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Please select a valid school medium.');
    }
    if (!Number.isFinite(parsedStudents) || parsedStudents < 0) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Total students must be a valid non-negative number.'
      );
    }

    const nextStep = Math.max(school.onboardingStep || 1, 2);
    await School.collection.updateOne(
      { _id: school._id },
      {
        $set: {
          name: trimmedName,
          city: trimmedCity,
          medium: trimmedMedium,
          totalStudents: Math.floor(parsedStudents),
          onboardingStep: nextStep,
          updatedAt: new Date(),
        },
      }
    );

    return res.json({
      success: true,
      message: 'School details saved successfully.',
      data: {
        onboardingStep: nextStep,
        progress: getProgressPercent(nextStep, false),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to save school details.');
  }
}

async function saveStep2(req, res) {
  try {
    const { token, adminName, mobile, password } = req.body || {};
    const school = await resolveSchoolByToken(token, res);
    if (!school) return;

    if (!school.otpVerified) {
      return sendError(res, 403, 'OTP_REQUIRED', 'Please verify OTP before continuing.');
    }

    const trimmedName = String(adminName || '').trim();
    const normalizedMobile = normalizeMobile(mobile);
    const pwd = String(password || '');

    if (!trimmedName || !normalizedMobile || !pwd) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Admin name, mobile number, and password are required.'
      );
    }
    if (!/^\d{10}$/.test(normalizedMobile)) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Mobile number must be 10 digits.');
    }
    if (pwd.length < 6) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Password must be at least 6 characters long.'
      );
    }

    const existingUser = await User.findOne({ mobile: normalizedMobile });
    if (existingUser && existingUser.schoolId && String(existingUser.schoolId) !== String(school._id)) {
      return sendError(
        res,
        409,
        'DUPLICATE_MOBILE',
        'A user with this mobile number already exists.'
      );
    }

    const passwordHash = await bcrypt.hash(pwd, 10);
    if (existingUser) {
      existingUser.name = trimmedName;
      existingUser.passwordHash = passwordHash;
      existingUser.role = 'SchoolAdmin';
      existingUser.schoolId = school._id;
      existingUser.isActive = true;
      await existingUser.save();
    } else {
      await User.create({
        name: trimmedName,
        mobile: normalizedMobile,
        role: 'SchoolAdmin',
        passwordHash,
        schoolId: school._id,
        isActive: true,
      });
    }

    const nextStep = Math.max(school.onboardingStep || 1, 3);
    await School.collection.updateOne(
      { _id: school._id },
      {
        $set: {
          principalName: trimmedName,
          onboardingStep: nextStep,
          adminAccount: {
            name: trimmedName,
            mobile: normalizedMobile,
          },
          updatedAt: new Date(),
        },
      }
    );

    return res.json({
      success: true,
      message: 'Admin account saved successfully.',
      data: {
        onboardingStep: nextStep,
        progress: getProgressPercent(nextStep, false),
        admin: {
          name: trimmedName,
          mobile: normalizedMobile,
          role: 'SchoolAdmin',
        },
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to save admin account.');
  }
}

async function saveStep3(req, res) {
  try {
    const { token, classes } = req.body || {};
    const school = await resolveSchoolByToken(token, res);
    if (!school) return;

    if (!school.otpVerified) {
      return sendError(res, 403, 'OTP_REQUIRED', 'Please verify OTP before continuing.');
    }

    const selected = Array.isArray(classes)
      ? Array.from(new Set(classes.map((c) => String(c || '').trim()).filter(Boolean)))
      : [];

    if (selected.length === 0) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Please select at least one class.');
    }

    const invalid = selected.filter((c) => !ALLOWED_CLASSES.includes(c));
    if (invalid.length > 0) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid class selection.');
    }

    const classSetup = selected.map((className) => ({
      className,
      sections: ['A', 'B'],
    }));

    const nextStep = Math.max(school.onboardingStep || 1, 4);
    await School.collection.updateOne(
      { _id: school._id },
      {
        $set: {
          classes: classSetup,
          onboardingStep: nextStep,
          updatedAt: new Date(),
        },
      }
    );

    return res.json({
      success: true,
      message: 'Classes and sections configured successfully.',
      data: {
        onboardingStep: nextStep,
        progress: getProgressPercent(nextStep, false),
        classes: classSetup,
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to save class configuration.');
  }
}

async function saveStep4(req, res) {
  try {
    const { token, teacherMobiles, students, skip } = req.body || {};
    const school = await resolveSchoolByToken(token, res);
    if (!school) return;

    if (!school.otpVerified) {
      return sendError(res, 403, 'OTP_REQUIRED', 'Please verify OTP before continuing.');
    }

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
    const teacherInvites = Array.isArray(school.teacherInvites) ? [...school.teacherInvites] : [];
    let importedStudentsCount = Number(school.importedStudentsCount || 0);

    if (!skip) {
      if (Array.isArray(teacherMobiles)) {
        for (const rawMobile of teacherMobiles) {
          const mobile = normalizeMobile(rawMobile);
          if (!/^\d{10}$/.test(mobile)) {
            return sendError(
              res,
              400,
              'VALIDATION_ERROR',
              'Each teacher mobile number must be 10 digits.'
            );
          }

          const inviteLink = `${clientUrl}/login?invite=${encodeURIComponent(school.onboardingToken)}&mobile=${mobile}`;
          const exists = teacherInvites.some((item) => item.mobile === mobile);
          if (!exists) {
            teacherInvites.push({
              mobile,
              inviteLink,
              invitedAt: new Date().toISOString(),
            });
          }

          await WhatsAppLog.create({
            schoolId: school._id,
            mobile,
            message: `Hello Teacher, you have been invited to join ${school.name} on School CRM: ${inviteLink}`,
            status: 'Sent',
            sentAt: new Date(),
          });
        }
      }

      if (Array.isArray(students) && students.length > 0) {
        for (let idx = 0; idx < students.length; idx += 1) {
          const item = students[idx] || {};
          const studentName = String(item.student_name || item.studentName || '').trim();
          const parentName = String(item.parent_name || item.parentName || '').trim();
          const mobile = normalizeMobile(item.mobile);
          const className = String(item.class_name || item.className || '').trim();
          const section = String(item.section || 'A').trim() || 'A';

          if (!studentName || !parentName || !/^\d{10}$/.test(mobile) || !className) {
            return sendError(
              res,
              400,
              'VALIDATION_ERROR',
              `Invalid student data at row ${idx + 1}. Name, parent name, 10-digit mobile, and class are required.`
            );
          }

          const enquiry = await Enquiry.create({
            student_name: studentName,
            parent_name: parentName,
            mobile,
            class_seeking: className,
            source: 'Walk-in',
            status: 'admitted',
          });

          const admissionNo = `ADM-${Date.now().toString().slice(-6)}-${idx + 1}-${crypto.randomInt(100, 999)}`;
          await Student.create({
            admission_no: admissionNo,
            enquiryId: enquiry._id,
            student_name: studentName,
            parent_name: parentName,
            mobile,
            class_name: className,
            section,
            status: 'active',
          });

          importedStudentsCount += 1;
        }
      }
    }

    await School.collection.updateOne(
      { _id: school._id },
      {
        $set: {
          teacherInvites,
          importedStudentsCount,
          onboardingStep: 4,
          onboardingComplete: true,
          updatedAt: new Date(),
        },
      }
    );

    const adminUser = await User.findOne({ schoolId: school._id, role: 'SchoolAdmin' }).lean();
    const tokenPayload = adminUser
      ? {
          id: String(adminUser._id),
          name: adminUser.name,
          mobile: adminUser.mobile,
          role: adminUser.role,
          schoolId: String(school._id),
          onboardingComplete: true,
        }
      : {
          id: `school-${String(school._id)}`,
          name: school.principalName || school.name,
          mobile: school.principalMobile,
          role: 'SchoolAdmin',
          schoolId: String(school._id),
          onboardingComplete: true,
        };

    const authToken = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      success: true,
      message: 'Onboarding completed successfully.',
      data: {
        onboardingComplete: true,
        onboardingStep: 4,
        progress: 100,
        teacherInvites,
        importedStudentsCount,
        token: authToken,
        user: tokenPayload,
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to complete onboarding.');
  }
}

async function getProgress(req, res) {
  try {
    const token = req.query.token;
    const school = await resolveSchoolByToken(token, res);
    if (!school) return;

    const step = school.onboardingStep || 1;
    const complete = Boolean(school.onboardingComplete);

    return res.json({
      success: true,
      data: {
        onboardingStep: step,
        onboardingComplete: complete,
        otpVerified: Boolean(school.otpVerified),
        progress: getProgressPercent(step, complete),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to fetch onboarding progress.');
  }
}

module.exports = {
  getOnboarding,
  sendOnboardingOtp,
  verifyOnboardingOtp,
  saveStep1,
  saveStep2,
  saveStep3,
  saveStep4,
  getProgress,
};

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { User } = require('../features/auth/user-model');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function getEffectiveRoles(user) {
  if (!user) return [];
  const primary = user.role ? String(user.role).toLowerCase() : '';
  const extras = Array.isArray(user.extraRoles)
    ? user.extraRoles.map((r) => String(r).toLowerCase()).filter(Boolean)
    : [];
  return Array.from(new Set([primary, ...extras].filter(Boolean)));
}

function hasAnyRole(user, roles) {
  const normalized = (roles || []).map((r) => String(r).toLowerCase());
  const effective = getEffectiveRoles(user);
  return effective.some((r) => normalized.includes(r));
}

// Auth Middleware
// Har API par Role Check hoga, sirf UI par nahi. Ye Guardrail hai.
async function authCheck(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: { code: 'NO_TOKEN', message: 'Login Required' },
    });
  }

  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      error: { code: 'NO_TOKEN', message: 'Login Required' },
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (
      decoded &&
      decoded.id &&
      mongoose.connection.readyState === 1 &&
      mongoose.Types.ObjectId.isValid(decoded.id)
    ) {
      const dbUser = await User.findById(decoded.id)
        .select('role extraRoles isActive schoolId')
        .lean();
      if (dbUser) {
        if (dbUser.isActive === false) {
          return res.status(401).json({
            success: false,
            error: { code: 'INVALID_TOKEN', message: 'Your session has expired. Please log in again.' },
          });
        }
        decoded.role = dbUser.role;
        decoded.extraRoles = Array.isArray(dbUser.extraRoles) ? dbUser.extraRoles : [];
        if (dbUser.schoolId) {
          decoded.schoolId = String(dbUser.schoolId);
        }
      }
    }
    if (!Array.isArray(decoded.extraRoles)) {
      decoded.extraRoles = [];
    }
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Your session has expired. Please log in again.' },
    });
  }
}

function roleCheck(allowedRoles) {
  const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());
  return (req, res, next) => {
    const effectiveRoles = getEffectiveRoles(req.user);
    if (!effectiveRoles.some((r) => normalizedAllowed.includes(r))) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You do not have permission to perform this action.' },
      });
    }
    return next();
  };
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();

  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
  if (!token) return next();

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Your session has expired. Please log in again.',
      error: { code: 'INVALID_TOKEN', message: 'Your session has expired. Please log in again.' },
    });
  }
}

module.exports = { authCheck, roleCheck, optionalAuth, getEffectiveRoles, hasAnyRole };

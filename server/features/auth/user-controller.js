const mongoose = require('mongoose');
const { User, EXTRA_ROLE_VALUES } = require('./user-model');
const { formatUserPayload } = require('./auth-controller');
const { paginateModelQuery } = require('../../utils/pagination');

function sendError(res, status, code, message) {
  return res.status(status).json({
    success: false,
    message,
    error: { code, message },
  });
}

function normalizeExtraRole(raw) {
  const lower = String(raw || '').trim().toLowerCase();
  return EXTRA_ROLE_VALUES.find((r) => r.toLowerCase() === lower) || null;
}

function hasSchoolAccess(reqUser, targetUser) {
  if (!reqUser || !reqUser.schoolId || !targetUser || !targetUser.schoolId) {
    return true;
  }
  return String(reqUser.schoolId) === String(targetUser.schoolId);
}

async function listUsers(req, res) {
  try {
    const filter = {
      role: { $ne: 'SuperAdmin' },
    };

    if (req.user && req.user.schoolId && mongoose.Types.ObjectId.isValid(req.user.schoolId)) {
      filter.schoolId = req.user.schoolId;
    }

    const search = String((req.query && req.query.search) || '').trim();
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { mobile: regex }, { email: regex }];
    }

    const roleFilter = String((req.query && req.query.role) || '').trim();
    if (roleFilter && roleFilter.toLowerCase() !== 'all') {
      filter.role = roleFilter;
    }

    const { data: users, pagination } = await paginateModelQuery(User, filter, req.query, {
      select: 'name mobile email role extraRoles schoolId isActive createdAt updatedAt',
      sort: { createdAt: -1 },
      lean: true,
    });

    return res.json({
      success: true,
      data: {
        users: users.map(formatUserPayload),
        pagination,
      },
      pagination,
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to load users. Please try again.');
  }
}

async function getUserById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 400, 'INVALID_ID', 'Invalid user ID.');
    }

    const user = await User.findById(id)
      .select('name mobile email role extraRoles schoolId isActive createdAt updatedAt')
      .lean();

    if (!user) {
      return sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (!hasSchoolAccess(req.user, user)) {
      return sendError(res, 403, 'FORBIDDEN', 'You do not have permission to perform this action.');
    }

    return res.json({
      success: true,
      data: {
        user: formatUserPayload(user),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to load user details. Please try again.');
  }
}

async function assignExtraRoles(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 400, 'INVALID_ID', 'Invalid user ID.');
    }

    const user = await User.findById(id);
    if (!user) {
      return sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (!hasSchoolAccess(req.user, user)) {
      return sendError(res, 403, 'FORBIDDEN', 'You do not have permission to perform this action.');
    }

    const body = req.body || {};
    let nextExtraRoles = [];

    if (Array.isArray(body.extraRoles)) {
      for (const item of body.extraRoles) {
        const canonical = normalizeExtraRole(item);
        if (!canonical) {
          return sendError(
            res,
            400,
            'INVALID_ROLE',
            `Invalid extra role: ${String(item)}. Allowed roles: ${EXTRA_ROLE_VALUES.join(', ')}.`
          );
        }
        if (canonical !== user.role && !nextExtraRoles.includes(canonical)) {
          nextExtraRoles.push(canonical);
        }
      }
    } else if (typeof body.role === 'string' && body.role.trim()) {
      const canonical = normalizeExtraRole(body.role);
      if (!canonical) {
        return sendError(
          res,
          400,
          'INVALID_ROLE',
          `Invalid extra role: ${body.role}. Allowed roles: ${EXTRA_ROLE_VALUES.join(', ')}.`
        );
      }
      const existing = Array.isArray(user.extraRoles) ? [...user.extraRoles] : [];
      if (canonical !== user.role && !existing.includes(canonical)) {
        existing.push(canonical);
      }
      nextExtraRoles = existing;
    } else {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Please provide extraRoles array or role to assign.'
      );
    }

    const requesterPrimary = String((req.user && req.user.role) || '').toLowerCase();
    if (requesterPrimary !== 'owner' && requesterPrimary !== 'admin' && requesterPrimary !== 'superadmin') {
      if (nextExtraRoles.includes('Owner')) {
        return sendError(
          res,
          403,
          'FORBIDDEN',
          'Only the School Owner can assign the Owner role.'
        );
      }
    }

    if (nextExtraRoles.length > 2) {
      return sendError(
        res,
        400,
        'MAX_EXTRA_ROLES',
        'A user can have at most 2 extra roles.'
      );
    }

    // Primary role (user.role) is never modified by extraRoles
    user.extraRoles = nextExtraRoles;
    await user.save();

    return res.json({
      success: true,
      message: 'Extra roles updated successfully.',
      data: {
        user: formatUserPayload(user),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to update extra roles. Please try again.');
  }
}

async function removeExtraRole(req, res) {
  try {
    const { id, role } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 400, 'INVALID_ID', 'Invalid user ID.');
    }

    const canonical = normalizeExtraRole(role);
    if (!canonical) {
      return sendError(res, 400, 'INVALID_ROLE', 'Invalid extra role specified.');
    }

    const user = await User.findById(id);
    if (!user) {
      return sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (!hasSchoolAccess(req.user, user)) {
      return sendError(res, 403, 'FORBIDDEN', 'You do not have permission to perform this action.');
    }

    const current = Array.isArray(user.extraRoles) ? user.extraRoles : [];
    user.extraRoles = current.filter((r) => String(r).toLowerCase() !== canonical.toLowerCase());
    await user.save();

    return res.json({
      success: true,
      message: 'Extra role removed successfully.',
      data: {
        user: formatUserPayload(user),
      },
    });
  } catch (err) {
    return sendError(res, 500, 'SERVER_ERROR', 'Unable to remove extra role. Please try again.');
  }
}

module.exports = {
  listUsers,
  getUserById,
  assignExtraRoles,
  removeExtraRole,
};

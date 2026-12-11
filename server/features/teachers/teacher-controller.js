const { Teacher } = require('./teacher-model');
const { isTeacherRole, resolveTeacherIds, sendScopeForbidden } = require('../../middlewares/teacher-scope');
const { applySchoolFilter, withSchoolId } = require('../../middlewares/school-scope');
const {
  validateTeacherQuery,
  validateTeacherCreate,
  validateTeacherUpdate,
} = require('./teacher-validator');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createTeacherController({ TeacherModel = Teacher } = {}) {
  async function createTeacher(req, res) {
    try {
      const { valid, errors, sanitized } = validateTeacherCreate(req.body || {});
      if (!valid) {
        return res.status(400).json({
          success: false,
          message: errors[0],
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const existing = await TeacherModel.findOne({ mobile: sanitized.mobile });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'A teacher with this mobile number already exists.',
          error: {
            code: 'DUPLICATE_MOBILE',
            message: 'A teacher with this mobile number already exists.',
          },
        });
      }

      const teacher = await TeacherModel.create(withSchoolId(sanitized, req));

      return res.status(201).json({
        success: true,
        data: teacher,
        message: 'Teacher saved successfully.',
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'A teacher with this mobile number already exists.',
          error: {
            code: 'DUPLICATE_MOBILE',
            message: 'A teacher with this mobile number already exists.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to save teacher.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to save teacher.',
        },
      });
    }
  }

  async function listTeachers(req, res) {
    try {
      const { valid, errors, sanitized } = validateTeacherQuery(req.query || {});
      if (!valid) {
        return res.status(400).json({
          success: false,
          message: errors[0],
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const { search, subject, status } = sanitized;
      const filter = {};

      if (status) {
        filter.status = status;
      }

      if (subject) {
        filter.subjects = new RegExp(`^${escapeRegex(subject)}$`, 'i');
      }

      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');
        filter.$or = [
          { name: regex },
          { mobile: regex },
          { qualification: regex },
          { subjects: regex },
        ];
      }

      const teachers = await TeacherModel.find(applySchoolFilter(filter, req)).sort({ created_at: -1 });

      return res.status(200).json({
        success: true,
        data: teachers,
        message: 'Teacher list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Teacher list lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Teacher list lane me error aaya',
        },
      });
    }
  }

  async function getTeacherById(req, res) {
    try {
      const { id } = req.params;
      let teacher = null;
      if (id === 'me' && isTeacherRole(req)) {
        const teacherIds = await resolveTeacherIds(req, { TeacherModel });
        if (teacherIds.length > 0) {
          teacher = await TeacherModel.findOne({ _id: { $in: teacherIds } });
        }
      } else {
        teacher = await TeacherModel.findById(id);
      }

      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: 'Teacher not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Teacher not found.',
          },
        });
      }

      if (isTeacherRole(req)) {
        const teacherIds = await resolveTeacherIds(req, { TeacherModel });
        if (!teacherIds.includes(String(teacher._id))) {
          return sendScopeForbidden(
            res,
            'You can only view your own teacher profile.'
          );
        }
      }

      return res.status(200).json({
        success: true,
        data: teacher,
        message: 'Teacher detail',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid teacher ID.',
          error: {
            code: 'INVALID_ID',
            message: 'Invalid teacher ID.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Teacher detail lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Teacher detail lane me error aaya',
        },
      });
    }
  }

  async function updateTeacher(req, res) {
    try {
      const { id } = req.params;
      const existing = await TeacherModel.findById(id);

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Teacher not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Teacher not found.',
          },
        });
      }

      if (
        req.body &&
        Object.prototype.hasOwnProperty.call(req.body, 'mobile') &&
        String(req.body.mobile || '').trim() !== '' &&
        String(req.body.mobile).trim() !== existing.mobile
      ) {
        return res.status(400).json({
          success: false,
          message: 'Mobile number cannot be changed.',
          error: {
            code: 'MOBILE_IMMUTABLE',
            message: 'Mobile number cannot be changed.',
          },
        });
      }

      const { valid, errors, sanitized } = validateTeacherUpdate(req.body || {});
      if (!valid) {
        return res.status(400).json({
          success: false,
          message: errors[0],
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const updated = await TeacherModel.findByIdAndUpdate(
        id,
        { $set: sanitized },
        { new: true, runValidators: true }
      );

      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Teacher updated successfully.',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid teacher ID.',
          error: {
            code: 'INVALID_ID',
            message: 'Invalid teacher ID.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to update teacher.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to update teacher.',
        },
      });
    }
  }

  function blockDeleteTeacher(req, res) {
    return res.status(405).json({
      success: false,
      message: 'Deletion is not allowed. You can only mark teachers as Inactive.',
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Deletion is not allowed. You can only mark teachers as Inactive.',
      },
    });
  }

  return {
    createTeacher,
    listTeachers,
    getTeacherById,
    updateTeacher,
    blockDeleteTeacher,
  };
}

module.exports = { createTeacherController };

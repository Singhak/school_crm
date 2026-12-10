const { Teacher } = require('./teacher-model');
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
          message: 'Is Mobile par Teacher pehle se hai',
          error: {
            code: 'DUPLICATE_MOBILE',
            message: 'Is Mobile par Teacher pehle se hai',
          },
        });
      }

      const teacher = await TeacherModel.create(sanitized);

      return res.status(201).json({
        success: true,
        data: teacher,
        message: 'Teacher save ho gaya',
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'Is Mobile par Teacher pehle se hai',
          error: {
            code: 'DUPLICATE_MOBILE',
            message: 'Is Mobile par Teacher pehle se hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Teacher save karne me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Teacher save karne me error aaya',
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

      const teachers = await TeacherModel.find(filter).sort({ created_at: -1 });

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
      const teacher = await TeacherModel.findById(id);

      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: 'Teacher nahi mila',
          error: {
            code: 'NOT_FOUND',
            message: 'Teacher nahi mila',
          },
        });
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
          message: 'Teacher ID sahi nahi hai',
          error: {
            code: 'INVALID_ID',
            message: 'Teacher ID sahi nahi hai',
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
          message: 'Teacher nahi mila',
          error: {
            code: 'NOT_FOUND',
            message: 'Teacher nahi mila',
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
          message: 'Mobile number change nahi ho sakta',
          error: {
            code: 'MOBILE_IMMUTABLE',
            message: 'Mobile number change nahi ho sakta',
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
        message: 'Teacher update ho gaya',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Teacher ID sahi nahi hai',
          error: {
            code: 'INVALID_ID',
            message: 'Teacher ID sahi nahi hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Teacher update karne me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Teacher update karne me error aaya',
        },
      });
    }
  }

  function blockDeleteTeacher(req, res) {
    return res.status(405).json({
      success: false,
      message: 'Teacher delete karna allowed nahi hai, sirf Inactive kar sakte hain',
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Teacher delete karna allowed nahi hai, sirf Inactive kar sakte hain',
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

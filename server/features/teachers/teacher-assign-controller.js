const { Teacher } = require('./teacher-model');
const { TeacherAssign, DAYS } = require('./teacher-assign-model');
const { isTeacherRole, resolveTeacherIds } = require('../../middlewares/teacher-scope');
const { validateAssignCreate, validateAssignQuery } = require('./teacher-assign-validator');
const { paginateArray } = require('../../utils/pagination');

const DAY_ORDER = DAYS.reduce((acc, day, idx) => {
  acc[day] = idx;
  return acc;
}, {});

function sortAssigns(items) {
  return items.slice().sort((a, b) => {
    const dayDiff = (DAY_ORDER[a.day] ?? 99) - (DAY_ORDER[b.day] ?? 99);
    if (dayDiff !== 0) return dayDiff;
    return Number(a.period || 0) - Number(b.period || 0);
  });
}

function formatAssignRecord(doc, teacherMap = new Map()) {
  const plain = doc && typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const populatedTeacher =
    plain.teacherId && typeof plain.teacherId === 'object' && plain.teacherId.name
      ? plain.teacherId
      : null;

  const rawTeacherId = populatedTeacher
    ? String(populatedTeacher._id || populatedTeacher.id || '')
    : String(plain.teacherId || '');

  const fallbackTeacher = populatedTeacher || teacherMap.get(rawTeacherId) || null;

  return {
    ...plain,
    teacherId: rawTeacherId,
    teacherName: fallbackTeacher ? fallbackTeacher.name : plain.teacherName || '',
    teacherMobile: fallbackTeacher ? fallbackTeacher.mobile : plain.teacherMobile || '',
    teacherStatus: fallbackTeacher ? fallbackTeacher.status : plain.teacherStatus || 'Active',
  };
}

async function resolveAssigns(queryOrPromise, TeacherModel) {
  const docs = await queryOrPromise;
  const list = Array.isArray(docs) ? docs : [];
  const needsLookup = list.some(
    (item) => !(item.teacherId && typeof item.teacherId === 'object' && item.teacherId.name)
  );
  const teacherMap = new Map();

  if (needsLookup && TeacherModel && typeof TeacherModel.find === 'function') {
    const teachers = await TeacherModel.find({});
    if (Array.isArray(teachers)) {
      teachers.forEach((t) => {
        teacherMap.set(String(t._id || t.id), t);
      });
    }
  }

  return sortAssigns(list.map((doc) => formatAssignRecord(doc, teacherMap)));
}

function createTeacherAssignController({
  TeacherModel = Teacher,
  TeacherAssignModel = TeacherAssign,
} = {}) {
  async function createAssign(req, res) {
    try {
      const { valid, errors, sanitized } = validateAssignCreate(req.body || {});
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

      const teacher = await TeacherModel.findById(sanitized.teacherId);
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

      if (String(teacher.status || 'Active').toLowerCase() !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Cannot assign an inactive teacher.',
          error: {
            code: 'INACTIVE_TEACHER',
            message: 'Cannot assign an inactive teacher.',
          },
        });
      }

      const teacherOverlap = await TeacherAssignModel.findOne({
        teacherId: sanitized.teacherId,
        day: sanitized.day,
        period: sanitized.period,
      });

      if (teacherOverlap) {
        return res.status(409).json({
          success: false,
          message: 'Teacher is already assigned at this time.',
          error: {
            code: 'TEACHER_OVERLAP',
            message: 'Teacher is already assigned at this time.',
          },
        });
      }

      const classOverlap = await TeacherAssignModel.findOne({
        className: sanitized.className,
        day: sanitized.day,
        period: sanitized.period,
      });

      if (classOverlap) {
        return res.status(409).json({
          success: false,
          message: 'A teacher is already assigned to this class and period.',
          error: {
            code: 'CLASS_PERIOD_OVERLAP',
            message: 'A teacher is already assigned to this class and period.',
          },
        });
      }

      const created = await TeacherAssignModel.create(sanitized);
      const formatted = formatAssignRecord(created, new Map([[String(teacher._id), teacher]]));

      return res.status(201).json({
        success: true,
        data: formatted,
        message: 'Teacher assigned successfully.',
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
      if (err && err.code === 11000) {
        const keyPattern = err.keyPattern || {};
        const message = keyPattern.className
          ? 'A teacher is already assigned to this class and period.'
          : 'Teacher is already assigned at this time.';
        return res.status(409).json({
          success: false,
          message,
          error: {
            code: keyPattern.className ? 'CLASS_PERIOD_OVERLAP' : 'TEACHER_OVERLAP',
            message,
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to assign teacher.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to assign teacher.',
        },
      });
    }
  }

  async function listAssigns(req, res) {
    try {
      const { valid, errors, sanitized } = validateAssignQuery(req.query || {});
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

      const filter = {};
      if (isTeacherRole(req)) {
        const teacherIds = await resolveTeacherIds(req, { TeacherModel });
        filter.teacherId = { $in: teacherIds };
      } else if (sanitized.teacherId) {
        filter.teacherId = sanitized.teacherId;
      }
      if (sanitized.className) filter.className = sanitized.className;
      if (sanitized.day) filter.day = sanitized.day;

      let query = TeacherAssignModel.find(filter);
      if (query && typeof query.populate === 'function') {
        query = query.populate('teacherId', 'name mobile status subjects');
      }

      const rawData = await resolveAssigns(query, TeacherModel);
      const { data, pagination } = paginateArray(rawData, req.query);

      return res.status(200).json({
        success: true,
        data,
        pagination,
        message: 'Assign list',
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
        message: err.message || 'Assign list lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Assign list lane me error aaya',
        },
      });
    }
  }

  async function getTimetable(req, res) {
    try {
      const { valid, errors, sanitized } = validateAssignQuery(req.query || {});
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

      const filter = {};
      if (sanitized.className) filter.className = sanitized.className;
      if (sanitized.day) filter.day = sanitized.day;
      if (isTeacherRole(req)) {
        const teacherIds = await resolveTeacherIds(req, { TeacherModel });
        filter.teacherId = { $in: teacherIds };
      } else if (sanitized.teacherId) {
        filter.teacherId = sanitized.teacherId;
      }

      let query = TeacherAssignModel.find(filter);
      if (query && typeof query.populate === 'function') {
        query = query.populate('teacherId', 'name mobile status subjects');
      }

      const data = await resolveAssigns(query, TeacherModel);

      return res.status(200).json({
        success: true,
        data,
        message: 'Timetable',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Timetable lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Timetable lane me error aaya',
        },
      });
    }
  }

  async function updateAssign(req, res) {
    try {
      const { id } = req.params;
      const existing = await TeacherAssignModel.findById(id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Assignment not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Assignment not found.',
          },
        });
      }

      const { valid, errors, sanitized } = validateAssignCreate(req.body || {});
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

      const teacher = await TeacherModel.findById(sanitized.teacherId);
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

      if (String(teacher.status || 'Active').toLowerCase() !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Cannot assign an inactive teacher.',
          error: {
            code: 'INACTIVE_TEACHER',
            message: 'Cannot assign an inactive teacher.',
          },
        });
      }

      const teacherOverlap = await TeacherAssignModel.findOne({
        _id: { $ne: id },
        teacherId: sanitized.teacherId,
        day: sanitized.day,
        period: sanitized.period,
      });

      if (teacherOverlap) {
        return res.status(409).json({
          success: false,
          message: 'Teacher is already assigned at this time.',
          error: {
            code: 'TEACHER_OVERLAP',
            message: 'Teacher is already assigned at this time.',
          },
        });
      }

      const classOverlap = await TeacherAssignModel.findOne({
        _id: { $ne: id },
        className: sanitized.className,
        day: sanitized.day,
        period: sanitized.period,
      });

      if (classOverlap) {
        return res.status(409).json({
          success: false,
          message: 'A teacher is already assigned to this class and period.',
          error: {
            code: 'CLASS_PERIOD_OVERLAP',
            message: 'A teacher is already assigned to this class and period.',
          },
        });
      }

      const updated = await TeacherAssignModel.findByIdAndUpdate(
        id,
        { $set: sanitized },
        { new: true, runValidators: true }
      );
      const formatted = formatAssignRecord(updated, new Map([[String(teacher._id), teacher]]));

      return res.status(200).json({
        success: true,
        data: formatted,
        message: 'Timetable slot updated successfully.',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid assignment ID.',
          error: {
            code: 'INVALID_ID',
            message: 'Invalid assignment ID.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to update assignment.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to update assignment.',
        },
      });
    }
  }

  async function deleteAssign(req, res) {
    try {
      const { id } = req.params;
      const deleted = await TeacherAssignModel.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Assignment not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Assignment not found.',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: deleted,
        message: 'Assignment deleted successfully.',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid assignment ID.',
          error: {
            code: 'INVALID_ID',
            message: 'Invalid assignment ID.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to delete assignment.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to delete assignment.',
        },
      });
    }
  }

  return {
    createAssign,
    listAssigns,
    getTimetable,
    updateAssign,
    deleteAssign,
  };
}

module.exports = { createTeacherAssignController };

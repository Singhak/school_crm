const { Student } = require('./student-model');
const { Admission } = require('../admission/admission-model');
const { TeacherAssign } = require('../teachers/teacher-assign-model');
const { Teacher } = require('../teachers/teacher-model');
const { validateStudentQuery, validateStudentUpdate } = require('./student-validator');
const {
  isTeacherRole,
  getTeacherAssignments,
  isClassAssigned,
  sendScopeForbidden,
} = require('../../middlewares/teacher-scope');
const { applySchoolFilter } = require('../../middlewares/school-scope');
const {
  paginateArray,
  parsePaginationQuery,
  buildPaginationMeta,
} = require('../../utils/pagination');

function createStudentController({
  StudentModel = Student,
  AdmissionModel = Admission,
  TeacherAssignModel = TeacherAssign,
  TeacherModel = Teacher,
} = {}) {
  async function listStudents(req, res) {
    try {
      const { valid, errors, sanitized } = validateStudentQuery(req.query || {});
      if (!valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const { search, class_name, section, status } = sanitized;
      const requestedClass = class_name || String((req.query && req.query.class) || '').trim();
      let teacherAssignments = null;

      if (isTeacherRole(req)) {
        const scope = await getTeacherAssignments(req, {
          TeacherAssignModel,
          TeacherModel,
        });
        teacherAssignments = scope.assignments;
        if (
          requestedClass &&
          !isClassAssigned(teacherAssignments, requestedClass, section)
        ) {
          return sendScopeForbidden(
            res,
            'You can only view your assigned classes.'
          );
        }
      }

      const filter = {};

      if (class_name) {
        filter.class_name = class_name;
      }
      if (section) {
        filter.section = section;
      }
      if (status) {
        filter.status = status;
      }

      if (search) {
        const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [
          { student_name: regex },
          { admission_no: regex },
          { mobile: regex },
          { parent_name: regex },
          { class_name: regex },
          { section: regex },
        ];
      }

      const scopedFilter = applySchoolFilter(filter, req);

      if (isTeacherRole(req)) {
        const students = await StudentModel.find(scopedFilter).sort({ created_at: -1 });
        const scoped = students
          .filter((stu) =>
            isClassAssigned(teacherAssignments || [], stu.class_name, stu.section)
          )
          .map((stu) => ({
            _id: stu._id,
            student_name: stu.student_name,
            admission_no: stu.admission_no,
            roll_no: stu.roll_no || '',
            class_name: stu.class_name,
            section: stu.section || '',
            status: stu.status,
          }));
        const active = scoped.filter(
          (s) => String(s.status || 'active').toLowerCase() === 'active'
        ).length;
        const stats = {
          total: scoped.length,
          active,
          left: scoped.length - active,
          classes: new Set(
            scoped.map((s) => String(s.class_name || '').trim()).filter(Boolean)
          ).size,
        };
        const { data, pagination } = paginateArray(scoped, req.query);
        return res.status(200).json({
          success: true,
          data,
          stats,
          pagination,
          message: 'Student list',
        });
      }

      const { isPaginated, page, limit, skip } = parsePaginationQuery(req.query);
      const canDbPaginate =
        typeof StudentModel.countDocuments === 'function' &&
        typeof StudentModel.distinct === 'function';

      if (!canDbPaginate) {
        const students = await StudentModel.find(scopedFilter).sort({ created_at: -1 });
        const active = students.filter(
          (s) => String(s.status || 'active').toLowerCase() === 'active'
        ).length;
        const stats = {
          total: students.length,
          active,
          left: students.length - active,
          classes: new Set(
            students.map((s) => String(s.class_name || '').trim()).filter(Boolean)
          ).size,
        };
        const { data, pagination } = paginateArray(students, req.query);
        return res.status(200).json({
          success: true,
          data,
          stats,
          pagination,
          message: 'Student list',
        });
      }

      const activeFilter = status
        ? String(status).toLowerCase() === 'active'
          ? scopedFilter
          : null
        : { ...scopedFilter, status: { $regex: /^active$/i } };

      const [totalCount, activeCount, distinctClasses, students] = await Promise.all([
        StudentModel.countDocuments(scopedFilter),
        activeFilter ? StudentModel.countDocuments(activeFilter) : Promise.resolve(0),
        StudentModel.distinct('class_name', scopedFilter),
        isPaginated
          ? StudentModel.find(scopedFilter).sort({ created_at: -1 }).skip(skip).limit(limit)
          : StudentModel.find(scopedFilter).sort({ created_at: -1 }),
      ]);

      const stats = {
        total: totalCount,
        active: activeCount,
        left: Math.max(0, totalCount - activeCount),
        classes: (distinctClasses || []).filter((c) => String(c || '').trim()).length,
      };
      const pagination = buildPaginationMeta({
        page,
        limit: isPaginated ? limit : totalCount,
        total: totalCount,
        isPaginated,
      });

      return res.status(200).json({
        success: true,
        data: students,
        stats,
        pagination,
        message: 'Student list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Student list lane me error aaya',
        },
      });
    }
  }

  async function getStudentById(req, res) {
    try {
      const { id } = req.params;
      const student = await StudentModel.findById(id);

      if (!student) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }

      if (isTeacherRole(req)) {
        const { assignments } = await getTeacherAssignments(req, {
          TeacherAssignModel,
          TeacherModel,
        });
        if (!isClassAssigned(assignments, student.class_name, student.section)) {
          return sendScopeForbidden(
            res,
            'You can only view your assigned classes.'
          );
        }
      }

      let admission = null;
      if (AdmissionModel) {
        if (student.admissionId && typeof AdmissionModel.findById === 'function') {
          admission = await AdmissionModel.findById(student.admissionId);
        }
        if (!admission && typeof AdmissionModel.findOne === 'function') {
          admission = await AdmissionModel.findOne({ studentId: student._id || id });
        }
      }

      return res.status(200).json({
        success: true,
        data: {
          student,
          admission,
        },
        message: 'Student detail',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Invalid student ID.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Student detail lane me error aaya',
        },
      });
    }
  }

  async function updateStudent(req, res) {
    try {
      const { id } = req.params;
      const { valid, errors, sanitized } = validateStudentUpdate(req.body || {});
      if (!valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: errors[0],
            details: errors,
          },
        });
      }

      const updated = await StudentModel.findByIdAndUpdate(
        id,
        { $set: sanitized },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Student updated successfully.',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Invalid student ID.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to update student.',
        },
      });
    }
  }

  return {
    listStudents,
    getStudentById,
    updateStudent,
  };
}

module.exports = { createStudentController };

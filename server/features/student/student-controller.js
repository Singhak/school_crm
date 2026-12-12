const mongoose = require('mongoose');
const { Student } = require('./student-model');
const { Admission } = require('../admission/admission-model');
const { generateAdmissionNo } = require('../admission/admission-controller');
const { TeacherAssign } = require('../teachers/teacher-assign-model');
const { Teacher } = require('../teachers/teacher-model');
const {
  validateStudentQuery,
  validateStudentInput,
  validateStudentUpdate,
} = require('./student-validator');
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
        const dashMatch = !section ? String(class_name).trim().match(/^(.+?)-([A-Za-z0-9]+)$/) : null;
        if (dashMatch) {
          const baseClass = dashMatch[1].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const parsedSection = dashMatch[2].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          filter.$and = filter.$and || [];
          filter.$and.push({
            $or: [
              { class_name },
              {
                class_name: new RegExp(`^${baseClass}$`, 'i'),
                section: new RegExp(`^${parsedSection}$`, 'i'),
              },
            ],
          });
        } else {
          filter.class_name = class_name;
        }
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

  async function createSingleStudentRecord(sanitized, schoolId, admissionNoOverride = '') {
    const admissionNo =
      admissionNoOverride || (await generateAdmissionNo(AdmissionModel, new Date()));
    const enquiryId = new mongoose.Types.ObjectId();

    const student = await StudentModel.create({
      schoolId: schoolId || null,
      admission_no: admissionNo,
      enquiryId,
      student_name: sanitized.student_name,
      gender: sanitized.gender || '',
      mobile: sanitized.mobile,
      parent_name: sanitized.parent_name,
      guardian_name: sanitized.guardian_name || '',
      address: sanitized.address || '',
      class_name: sanitized.class_name,
      section: sanitized.section,
      roll_no: sanitized.roll_no || '',
      category: sanitized.category || '',
      blood_group: sanitized.blood_group || '',
      status: sanitized.status || 'active',
    });

    const admission = await AdmissionModel.create({
      schoolId: schoolId || null,
      admission_no: admissionNo,
      enquiryId,
      studentId: student._id || student.id,
      class_name: sanitized.class_name,
      section: sanitized.section,
      roll_no: sanitized.roll_no || '',
      admission_date: new Date(),
      status: 'active',
    });

    if (typeof StudentModel.findByIdAndUpdate === 'function') {
      await StudentModel.findByIdAndUpdate(student._id || student.id, {
        $set: { admissionId: admission._id || admission.id },
      });
      student.admissionId = admission._id || admission.id;
    }

    return student;
  }

  async function createStudent(req, res) {
    try {
      const { valid, errors, sanitized } = validateStudentInput(req.body || {});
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

      const schoolId = req.user && req.user.schoolId ? req.user.schoolId : null;
      const student = await createSingleStudentRecord(sanitized, schoolId);

      return res.status(201).json({
        success: true,
        data: student,
        message: 'Student added successfully.',
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_STUDENT',
            message: 'Student with this admission number already exists.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to add student.',
        },
      });
    }
  }

  async function bulkCreateStudents(req, res) {
    try {
      const rawList = Array.isArray(req.body && req.body.students)
        ? req.body.students
        : Array.isArray(req.body)
        ? req.body
        : [];

      if (rawList.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'At least one student row is required.',
          },
        });
      }

      const schoolId = req.user && req.user.schoolId ? req.user.schoolId : null;
      const validRows = [];
      const rowErrors = [];

      rawList.forEach((item, idx) => {
        const { valid, errors, sanitized } = validateStudentInput(item || {});
        if (!valid) {
          rowErrors.push({
            row: idx + 1,
            student_name: (item && item.student_name) || `Row ${idx + 1}`,
            message: errors[0],
          });
          return;
        }
        validRows.push(sanitized);
      });

      if (validRows.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: rowErrors[0] ? rowErrors[0].message : 'No valid student rows found.',
            details: rowErrors,
          },
        });
      }

      // Generate sequential admission numbers cleanly for the batch
      const firstAdm = await generateAdmissionNo(AdmissionModel, new Date());
      const match = String(firstAdm).match(/^(.*-)(\d+)$/);
      const prefix = match ? match[1] : `ADM-${new Date().getFullYear()}-`;
      let nextSeq = match ? Number(match[2]) : 1;

      const created = [];
      let skippedCount = 0;

      for (const row of validRows) {
        const existingFilter = {
          student_name: row.student_name,
          mobile: row.mobile,
          class_name: row.class_name,
        };
        if (schoolId) existingFilter.schoolId = schoolId;

        const dup = await StudentModel.findOne(existingFilter).lean();
        if (dup) {
          skippedCount += 1;
          continue;
        }

        const admNo = `${prefix}${String(nextSeq).padStart(3, '0')}`;
        nextSeq += 1;
        const studentDoc = await createSingleStudentRecord(row, schoolId, admNo);
        created.push(studentDoc);
      }

      return res.status(201).json({
        success: true,
        data: created,
        meta: {
          createdCount: created.length,
          skippedCount,
          errorCount: rowErrors.length,
        },
        errors: rowErrors,
        message: `${created.length} student(s) added${skippedCount > 0 ? `, ${skippedCount} duplicate(s) skipped` : ''}.`,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to bulk upload students.',
        },
      });
    }
  }

  return {
    listStudents,
    getStudentById,
    createStudent,
    bulkCreateStudents,
    updateStudent,
  };
}

module.exports = { createStudentController };

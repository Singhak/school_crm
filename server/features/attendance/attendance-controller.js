const { Student } = require('../student/student-model');
const { Attendance } = require('./attendance-model');
const { TeacherAssign } = require('../teachers/teacher-assign-model');
const { Teacher } = require('../teachers/teacher-model');
const {
  isTeacherRole,
  getTeacherAssignments,
  isClassAssigned,
  sendScopeForbidden,
} = require('../../middlewares/teacher-scope');
const { resolveEffectiveAttendance } = require('./attendance-utils');
const {
  formatDateYMD,
  getTodayDateOnly,
  isFutureDate,
  normalizeDateOnly,
  validateMarkAttendance,
} = require('./attendance-validator');

function buildStats(records) {
  const total = records.length;
  let present = 0;
  let absent = 0;
  let late = 0;

  for (const r of records) {
    if (r.status === 'Present') present += 1;
    else if (r.status === 'Absent') absent += 1;
    else if (r.status === 'Late') late += 1;
  }

  return { total, present, absent, late };
}

function buildStudentClassFilter(className) {
  const raw = String(className || '').trim();
  const dashMatch = raw.match(/^(.+?)-([A-Za-z0-9]+)$/);
  if (dashMatch) {
    const baseClass = dashMatch[1].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parsedSection = dashMatch[2].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return {
      status: 'active',
      $or: [
        { class_name: raw },
        {
          class_name: new RegExp(`^${baseClass}$`, 'i'),
          section: new RegExp(`^${parsedSection}$`, 'i'),
        },
      ],
    };
  }
  return { class_name: raw, status: 'active' };
}

function createAttendanceController({
  AttendanceModel = Attendance,
  StudentModel = Student,
  TeacherAssignModel = TeacherAssign,
  TeacherModel = Teacher,
} = {}) {
  async function getClassList(req, res) {
    try {
      const className = String(req.query.class || req.query.className || '').trim();
      const distinctClasses = await StudentModel.distinct('class_name', { status: 'active' });
      let classes = distinctClasses
        .map((c) => String(c || '').trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

      let teacherAssignments = null;
      if (isTeacherRole(req)) {
        const hasDbOrMock =
          TeacherAssignModel !== TeacherAssign ||
          (TeacherAssign.db && TeacherAssign.db.readyState === 1);
        if (hasDbOrMock) {
          const { assignments, assignedClasses } = await getTeacherAssignments(req, {
            TeacherAssignModel,
            TeacherModel,
          });
          teacherAssignments = assignments;
          if (assignedClasses.length > 0) {
            classes = assignedClasses;
          } else {
            classes = classes.filter((c) => isClassAssigned(assignments, c));
          }
        }
      }

      if (!className) {
        return res.status(200).json({
          success: true,
          data: [],
          classes,
          message: 'Class list',
        });
      }

      let students = await StudentModel.find(buildStudentClassFilter(className)).sort({
        roll_no: 1,
        student_name: 1,
      });

      if (teacherAssignments) {
        students = students.filter((stu) =>
          isClassAssigned(teacherAssignments, stu.class_name, stu.section)
        );
      }

      return res.status(200).json({
        success: true,
        data: students,
        classes,
        message: 'Class student list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Class list lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Class list lane me error aaya',
        },
      });
    }
  }

  async function getAttendance(req, res) {
    try {
      const className = String(req.query.class || req.query.className || '').trim();
      const rawDate = req.query.date;
      const targetDate = rawDate ? normalizeDateOnly(rawDate) : getTodayDateOnly();

      if (!targetDate) {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid date.',
          error: { code: 'INVALID_DATE', message: 'Please select a valid date.' },
        });
      }

      if (!className) {
        return res.status(200).json({
          success: true,
          data: {
            className: '',
            date: formatDateYMD(targetDate),
            alreadyMarked: false,
            records: [],
            stats: { total: 0, present: 0, absent: 0, late: 0 },
          },
          message: 'Please select a class.',
        });
      }

      let students = await StudentModel.find(buildStudentClassFilter(className)).sort({
        roll_no: 1,
        student_name: 1,
      });

      if (isTeacherRole(req)) {
        const hasDbOrMock =
          TeacherAssignModel !== TeacherAssign ||
          (TeacherAssign.db && TeacherAssign.db.readyState === 1);
        if (hasDbOrMock) {
          const { assignments } = await getTeacherAssignments(req, {
            TeacherAssignModel,
            TeacherModel,
          });
          students = students.filter((stu) =>
            isClassAssigned(assignments, stu.class_name, stu.section)
          );
        }
      }

      const studentIds = students.map((s) => s._id);
      const rawExistingAttendance = studentIds.length
        ? await AttendanceModel.find({
            className,
            date: targetDate,
            studentId: { $in: studentIds },
          })
        : [];
      const existingAttendance = resolveEffectiveAttendance(rawExistingAttendance);

      const existingMap = new Map();
      for (const att of existingAttendance) {
        existingMap.set(String(att.studentId), att);
      }

      const alreadyMarked = existingAttendance.length > 0;
      const records = students.map((student) => {
        const saved = existingMap.get(String(student._id));
        return {
          studentId: student._id,
          student_name: student.student_name,
          admission_no: student.admission_no,
          roll_no: student.roll_no || '',
          section: student.section || '',
          class_name: student.class_name,
          status: saved ? saved.status : 'Present',
          saved: Boolean(saved),
          markedBy: saved ? saved.markedBy : null,
          markedAt: saved ? saved.markedAt : null,
        };
      });

      return res.status(200).json({
        success: true,
        data: {
          className,
          date: formatDateYMD(targetDate),
          alreadyMarked,
          records,
          stats: buildStats(records),
        },
        message: 'Attendance list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Attendance lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Attendance lane me error aaya',
        },
      });
    }
  }

  async function markAttendance(req, res) {
    try {
      const { valid, errors, sanitized } = validateMarkAttendance(req.body || {});
      if (!valid) {
        const msg = errors[0];
        const code = isFutureDate(normalizeDateOnly((req.body || {}).date))
          ? 'FUTURE_DATE'
          : 'VALIDATION_ERROR';
        return res.status(400).json({
          success: false,
          message: msg,
          error: {
            code,
            message: msg,
            details: errors,
          },
        });
      }

      const { className, date, dateStr, records } = sanitized;

      if (isTeacherRole(req)) {
        const hasDbOrMock =
          TeacherAssignModel !== TeacherAssign ||
          (TeacherAssign.db && TeacherAssign.db.readyState === 1);
        if (hasDbOrMock) {
          const { assignments } = await getTeacherAssignments(req, {
            TeacherAssignModel,
            TeacherModel,
          });
          if (!isClassAssigned(assignments, className)) {
            return sendScopeForbidden(
              res,
              'You can only mark attendance for your assigned classes.'
            );
          }
          const reqStudentIds = records.map((r) => r.studentId).filter(Boolean);
          if (reqStudentIds.length > 0) {
            const targetStudents = await StudentModel.find({ _id: { $in: reqStudentIds } })
              .select('_id class_name section')
              .lean();
            const hasOutOfScopeStudent = targetStudents.some(
              (stu) => !isClassAssigned(assignments, stu.class_name, stu.section)
            );
            if (hasOutOfScopeStudent) {
              return sendScopeForbidden(
                res,
                'You can only mark attendance for students in your assigned class and section.'
              );
            }
          }
        }
      }

      const studentIds = records.map((r) => r.studentId);

      const existingClassRecord = await AttendanceModel.findOne({ className, date });
      if (existingClassRecord) {
        return res.status(409).json({
          success: false,
          message: 'Attendance for this class has already been marked today.',
          error: {
            code: 'DUPLICATE_ATTENDANCE',
            message: 'Attendance for this class has already been marked today.',
          },
        });
      }

      const existingStudentRecord = await AttendanceModel.findOne({
        studentId: { $in: studentIds },
        date,
      });
      if (existingStudentRecord) {
        return res.status(409).json({
          success: false,
          message: 'Attendance for this class has already been marked today.',
          error: {
            code: 'DUPLICATE_ATTENDANCE',
            message: 'Attendance for this class has already been marked today.',
          },
        });
      }

      const markedBy =
        (req.user && (req.user.name || req.user.email || req.user.role || req.user.id)) ||
        'Teacher';
      const now = new Date();

      const docs = records.map((r) => ({
        studentId: r.studentId,
        className,
        date,
        status: r.status,
        markedBy: String(markedBy),
        markedAt: now,
      }));

      const saved = await AttendanceModel.insertMany(docs);

      return res.status(201).json({
        success: true,
        message: 'Attendance saved successfully.',
        data: {
          className,
          date: dateStr,
          count: saved.length,
          records: saved,
          stats: buildStats(saved),
        },
      });
    } catch (err) {
      if (err && err.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'Attendance for this class has already been marked today.',
          error: {
            code: 'DUPLICATE_ATTENDANCE',
            message: 'Attendance for this class has already been marked today.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to save attendance.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to save attendance.',
        },
      });
    }
  }

  return {
    getClassList,
    getAttendance,
    markAttendance,
  };
}

module.exports = { createAttendanceController };

const { Teacher } = require('./teacher-model');
const { TeacherAttendance } = require('./teacher-attendance-model');
const {
  formatDateYMD,
  getTodayDateOnly,
  isFutureDate,
  normalizeDateOnly,
  validateMarkTeacherAttendance,
} = require('./teacher-attendance-validator');

function buildStats(records) {
  const total = records.length;
  let present = 0;
  let absent = 0;
  let late = 0;
  let leave = 0;

  for (const r of records) {
    if (r.status === 'Present') present += 1;
    else if (r.status === 'Absent') absent += 1;
    else if (r.status === 'Late') late += 1;
    else if (r.status === 'Leave') leave += 1;
  }

  return { total, present, absent, late, leave };
}

function createTeacherAttendanceController({
  TeacherAttendanceModel = TeacherAttendance,
  TeacherModel = Teacher,
} = {}) {
  async function getTeacherAttendance(req, res) {
    try {
      const rawDate = req.query.date;
      const targetDate = rawDate ? normalizeDateOnly(rawDate) : getTodayDateOnly();

      if (!targetDate) {
        return res.status(400).json({
          success: false,
          message: 'Sahi date select karo',
          error: { code: 'INVALID_DATE', message: 'Sahi date select karo' },
        });
      }

      const activeTeachers = await TeacherModel.find({ status: 'Active' }).sort({ name: 1 });
      const teacherIds = activeTeachers.map((t) => t._id);

      const existingAttendance = teacherIds.length
        ? await TeacherAttendanceModel.find({
            date: targetDate,
            teacherId: { $in: teacherIds },
          })
        : [];

      const existingMap = new Map();
      for (const att of existingAttendance) {
        existingMap.set(String(att.teacherId), att);
      }

      const alreadyMarked = existingAttendance.length > 0;

      const records = activeTeachers.map((teacher) => {
        const saved = existingMap.get(String(teacher._id));
        return {
          teacherId: teacher._id,
          name: teacher.name,
          subjects: Array.isArray(teacher.subjects) ? teacher.subjects : [],
          mobile: teacher.mobile || '',
          qualification: teacher.qualification || '',
          status: saved ? saved.status : 'Present',
          saved: Boolean(saved),
          markedBy: saved ? saved.markedBy : null,
          markedAt: saved ? saved.markedAt : null,
        };
      });

      return res.status(200).json({
        success: true,
        data: {
          date: formatDateYMD(targetDate),
          alreadyMarked,
          records,
          stats: buildStats(records),
        },
        message: 'Teacher Attendance list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Teacher Attendance lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Teacher Attendance lane me error aaya',
        },
      });
    }
  }

  async function markTeacherAttendance(req, res) {
    try {
      const { valid, errors, sanitized } = validateMarkTeacherAttendance(req.body || {});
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

      const { date, dateStr, records } = sanitized;
      const teacherIds = records.map((r) => r.teacherId);

      const existingDateRecord = await TeacherAttendanceModel.findOne({ date });
      if (existingDateRecord) {
        return res.status(409).json({
          success: false,
          message: 'Aaj ki Teacher Attendance ho chuki hai',
          error: {
            code: 'DUPLICATE_ATTENDANCE',
            message: 'Aaj ki Teacher Attendance ho chuki hai',
          },
        });
      }

      const existingTeacherRecord = await TeacherAttendanceModel.findOne({
        teacherId: { $in: teacherIds },
        date,
      });
      if (existingTeacherRecord) {
        return res.status(409).json({
          success: false,
          message: 'Aaj ki Teacher Attendance ho chuki hai',
          error: {
            code: 'DUPLICATE_ATTENDANCE',
            message: 'Aaj ki Teacher Attendance ho chuki hai',
          },
        });
      }

      const markedBy =
        (req.user && (req.user.name || req.user.email || req.user.role || req.user.id)) ||
        'Admin';
      const now = new Date();

      const docs = records.map((r) => ({
        teacherId: r.teacherId,
        date,
        status: r.status,
        markedBy: String(markedBy),
        markedAt: now,
      }));

      const saved = await TeacherAttendanceModel.insertMany(docs);

      return res.status(201).json({
        success: true,
        message: 'Teacher Attendance save ho gayi',
        data: {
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
          message: 'Aaj ki Teacher Attendance ho chuki hai',
          error: {
            code: 'DUPLICATE_ATTENDANCE',
            message: 'Aaj ki Teacher Attendance ho chuki hai',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Teacher Attendance save karne me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Teacher Attendance save karne me error aaya',
        },
      });
    }
  }

  return {
    getTeacherAttendance,
    markTeacherAttendance,
  };
}

module.exports = { createTeacherAttendanceController };

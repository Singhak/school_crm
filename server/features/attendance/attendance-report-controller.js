const { Student } = require('../student/student-model');
const { Attendance } = require('./attendance-model');
const { resolveEffectiveAttendance } = require('./attendance-utils');
const {
  formatDateYMD,
  getTodayDateOnly,
  normalizeDateOnly,
} = require('./attendance-validator');

function getCurrentMonthStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function roundPct(present, total) {
  if (!total || total <= 0) return 0;
  return Number(((present / total) * 100).toFixed(2));
}

function resolveDateRange({ month, from, to } = {}) {
  const rawFrom = String(from || '').trim();
  const rawTo = String(to || '').trim();
  const rawMonth = String(month || '').trim();

  if (rawFrom || rawTo) {
    const startDate = rawFrom ? normalizeDateOnly(rawFrom) : null;
    const endDate = rawTo ? normalizeDateOnly(rawTo) : null;

    if (rawFrom && !startDate) {
      return { error: 'Please select a valid From date.' };
    }
    if (rawTo && !endDate) {
      return { error: 'Please select a valid To date.' };
    }
    if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
      return { error: 'From date cannot be later than To date.' };
    }

    const effectiveStart =
      startDate || new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1));
    const effectiveEnd =
      endDate ||
      new Date(Date.UTC(effectiveStart.getUTCFullYear(), effectiveStart.getUTCMonth() + 1, 0));

    return {
      startDate: effectiveStart,
      endDate: effectiveEnd,
      month: `${effectiveStart.getUTCFullYear()}-${String(effectiveStart.getUTCMonth() + 1).padStart(2, '0')}`,
      from: formatDateYMD(effectiveStart),
      to: formatDateYMD(effectiveEnd),
    };
  }

  const targetMonth = rawMonth || getCurrentMonthStr();
  const match = /^(\d{4})-(\d{2})$/.exec(targetMonth);
  if (!match) {
    return { error: 'Please select a valid month (YYYY-MM).' };
  }

  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) {
    return { error: 'Please select a valid month (YYYY-MM).' };
  }

  const startDate = new Date(Date.UTC(year, monthIdx, 1));
  const endDate = new Date(Date.UTC(year, monthIdx + 1, 0));

  return {
    startDate,
    endDate,
    month: targetMonth,
    from: formatDateYMD(startDate),
    to: formatDateYMD(endDate),
  };
}

function buildDateFilter(startDate, endDate) {
  return { $gte: startDate, $lte: endDate };
}

function createAttendanceReportController({
  AttendanceModel = Attendance,
  StudentModel = Student,
} = {}) {
  async function getSummary(req, res) {
    try {
      const className = String(req.query.class || req.query.className || '').trim();
      const range = resolveDateRange({
        month: req.query.month,
        from: req.query.from,
        to: req.query.to,
      });

      if (range.error) {
        return res.status(400).json({
          success: false,
          message: range.error,
          error: { code: 'VALIDATION_ERROR', message: range.error },
        });
      }

      const studentFilter = { status: 'active' };
      if (className) studentFilter.class_name = className;

      const students = await StudentModel.find(studentFilter).sort({
        class_name: 1,
        roll_no: 1,
        student_name: 1,
      });
      const studentIds = students.map((s) => s._id);

      const todayDate = getTodayDateOnly();
      const todayFilter = { date: todayDate };
      if (className) todayFilter.className = className;

      const periodFilter = {
        date: buildDateFilter(range.startDate, range.endDate),
      };
      if (className) periodFilter.className = className;

      const [rawTodayRecords, rawPeriodRecords] = await Promise.all([
        AttendanceModel.find(todayFilter),
        AttendanceModel.find(periodFilter),
      ]);
      const todayRecords = resolveEffectiveAttendance(rawTodayRecords);
      const periodRecords = resolveEffectiveAttendance(rawPeriodRecords);

      let presentToday = 0;
      let absentToday = 0;
      let lateToday = 0;
      let leaveToday = 0;

      for (const r of todayRecords) {
        if (r.status === 'Present') presentToday += 1;
        else if (r.status === 'Absent') absentToday += 1;
        else if (r.status === 'Late') lateToday += 1;
        else if (r.status === 'Leave') leaveToday += 1;
      }

      let totalPresent = 0;
      let totalAbsent = 0;
      let totalLate = 0;
      let totalLeave = 0;
      const byStudent = new Map();

      for (const r of periodRecords) {
        if (r.status === 'Present') totalPresent += 1;
        else if (r.status === 'Absent') totalAbsent += 1;
        else if (r.status === 'Late') totalLate += 1;
        else if (r.status === 'Leave') totalLeave += 1;

        const key = String(r.studentId);
        const cur = byStudent.get(key) || { total: 0, present: 0 };
        cur.total += 1;
        if (r.status === 'Present') cur.present += 1;
        byStudent.set(key, cur);
      }

      let lowAttendanceCount = 0;
      for (const stats of byStudent.values()) {
        if (stats.total > 0 && roundPct(stats.present, stats.total) < 75) {
          lowAttendanceCount += 1;
        }
      }

      const totalRecords = periodRecords.length;
      const averagePercentage = roundPct(totalPresent, totalRecords);

      return res.status(200).json({
        success: true,
        data: {
          className,
          month: range.month,
          from: range.from,
          to: range.to,
          totalStudents: studentIds.length,
          presentToday,
          absentToday,
          lateToday,
          leaveToday,
          averagePercentage,
          totalRecords,
          totalPresent,
          totalAbsent,
          totalLate,
          totalLeave,
          lowAttendanceCount,
        },
        message: 'Attendance report summary',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Attendance summary lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Attendance summary lane me error aaya',
        },
      });
    }
  }

  async function getStudentWise(req, res) {
    try {
      const className = String(req.query.class || req.query.className || '').trim();
      const studentId = String(req.query.studentId || '').trim();
      const range = resolveDateRange({
        month: req.query.month,
        from: req.query.from,
        to: req.query.to,
      });

      if (range.error) {
        return res.status(400).json({
          success: false,
          message: range.error,
          error: { code: 'VALIDATION_ERROR', message: range.error },
        });
      }

      const studentFilter = { status: 'active' };
      if (className) studentFilter.class_name = className;
      if (studentId) studentFilter._id = studentId;

      const students = await StudentModel.find(studentFilter).sort({
        class_name: 1,
        roll_no: 1,
        student_name: 1,
      });

      const periodFilter = {
        date: buildDateFilter(range.startDate, range.endDate),
      };
      if (className) periodFilter.className = className;
      if (studentId) periodFilter.studentId = studentId;

      const rawAttendanceRecords = await AttendanceModel.find(periodFilter);
      const attendanceRecords = resolveEffectiveAttendance(rawAttendanceRecords);

      if (attendanceRecords.length === 0) {
        return res.status(200).json({
          success: true,
          data: {
            className,
            month: range.month,
            from: range.from,
            to: range.to,
            totalRecords: 0,
            records: [],
          },
          message: 'No attendance records found.',
        });
      }

      const statsMap = new Map();
      for (const rec of attendanceRecords) {
        const key = String(rec.studentId);
        const cur = statsMap.get(key) || {
          totalDays: 0,
          present: 0,
          absent: 0,
          late: 0,
          leave: 0,
        };
        cur.totalDays += 1;
        if (rec.status === 'Present') cur.present += 1;
        else if (rec.status === 'Absent') cur.absent += 1;
        else if (rec.status === 'Late') cur.late += 1;
        else if (rec.status === 'Leave') cur.leave += 1;
        statsMap.set(key, cur);
      }

      const records = students.map((student) => {
        const st = statsMap.get(String(student._id)) || {
          totalDays: 0,
          present: 0,
          absent: 0,
          late: 0,
          leave: 0,
        };
        const percentage = roundPct(st.present, st.totalDays);
        return {
          studentId: student._id,
          student_name: student.student_name,
          admission_no: student.admission_no || '',
          roll_no: student.roll_no || '',
          class_name: student.class_name,
          section: student.section || '',
          totalDays: st.totalDays,
          present: st.present,
          absent: st.absent,
          late: st.late,
          leave: st.leave,
          percentage,
          isLowAttendance: st.totalDays > 0 && percentage < 75,
        };
      });

      return res.status(200).json({
        success: true,
        data: {
          className,
          month: range.month,
          from: range.from,
          to: range.to,
          totalRecords: attendanceRecords.length,
          records,
        },
        message: 'Student-wise attendance report',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Student-wise report lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Student-wise report lane me error aaya',
        },
      });
    }
  }

  async function getClassWise(req, res) {
    try {
      const className = String(req.query.class || req.query.className || '').trim();
      const range = resolveDateRange({
        month: req.query.month,
        from: req.query.from,
        to: req.query.to,
      });

      if (range.error) {
        return res.status(400).json({
          success: false,
          message: range.error,
          error: { code: 'VALIDATION_ERROR', message: range.error },
        });
      }

      const studentFilter = { status: 'active' };
      if (className) studentFilter.class_name = className;

      const periodFilter = {
        date: buildDateFilter(range.startDate, range.endDate),
      };
      if (className) periodFilter.className = className;

      const [students, rawAttendanceRecords] = await Promise.all([
        StudentModel.find(studentFilter).sort({ class_name: 1 }),
        AttendanceModel.find(periodFilter),
      ]);
      const attendanceRecords = resolveEffectiveAttendance(rawAttendanceRecords);

      const classMap = new Map();

      for (const s of students) {
        const cls = String(s.class_name || '').trim();
        if (!cls) continue;
        const entry = classMap.get(cls) || {
          className: cls,
          totalStudents: 0,
          totalRecords: 0,
          present: 0,
          absent: 0,
          late: 0,
          leave: 0,
        };
        entry.totalStudents += 1;
        classMap.set(cls, entry);
      }

      for (const rec of attendanceRecords) {
        const cls = String(rec.className || '').trim();
        if (!cls) continue;
        const entry = classMap.get(cls) || {
          className: cls,
          totalStudents: 0,
          totalRecords: 0,
          present: 0,
          absent: 0,
          late: 0,
          leave: 0,
        };
        entry.totalRecords += 1;
        if (rec.status === 'Present') entry.present += 1;
        else if (rec.status === 'Absent') entry.absent += 1;
        else if (rec.status === 'Late') entry.late += 1;
        else if (rec.status === 'Leave') entry.leave += 1;
        classMap.set(cls, entry);
      }

      const classes = Array.from(classMap.values())
        .sort((a, b) => a.className.localeCompare(b.className, undefined, { numeric: true }))
        .map((item) => ({
          ...item,
          averagePercentage: roundPct(item.present, item.totalRecords),
        }));

      return res.status(200).json({
        success: true,
        data: {
          month: range.month,
          from: range.from,
          to: range.to,
          totalRecords: attendanceRecords.length,
          classes,
        },
        message: 'Class-wise attendance report',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Class-wise report lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Class-wise report lane me error aaya',
        },
      });
    }
  }

  async function getDaily(req, res) {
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

      const filter = { date: targetDate };
      if (className) filter.className = className;

      const rawAttendanceRecords = await AttendanceModel.find(filter);
      const attendanceRecords = resolveEffectiveAttendance(rawAttendanceRecords);

      const studentFilter = { status: 'active' };
      if (className) studentFilter.class_name = className;
      const students = await StudentModel.find(studentFilter).sort({
        class_name: 1,
        roll_no: 1,
        student_name: 1,
      });

      const studentMap = new Map();
      for (const s of students) {
        studentMap.set(String(s._id), s);
      }

      const dateStr = formatDateYMD(targetDate);
      const records = attendanceRecords
        .map((rec) => {
          const student = studentMap.get(String(rec.studentId));
          return {
            _id: rec._id,
            studentId: rec.studentId,
            student_name: student ? student.student_name : 'Student',
            admission_no: student ? student.admission_no || '' : '',
            roll_no: student ? student.roll_no || '' : '',
            className: rec.className || (student ? student.class_name : ''),
            date: dateStr,
            status: rec.status,
            markedBy: rec.markedBy || '',
          };
        })
        .sort((a, b) => {
          const clsCmp = a.className.localeCompare(b.className, undefined, { numeric: true });
          if (clsCmp !== 0) return clsCmp;
          return a.student_name.localeCompare(b.student_name);
        });

      return res.status(200).json({
        success: true,
        data: {
          date: dateStr,
          className,
          total: records.length,
          records,
        },
        message: 'Daily attendance list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Daily attendance lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Daily attendance lane me error aaya',
        },
      });
    }
  }

  return {
    getSummary,
    getStudentWise,
    getClassWise,
    getDaily,
  };
}

module.exports = {
  createAttendanceReportController,
  resolveDateRange,
  roundPct,
};

const { Student } = require('../student/student-model');
const { Attendance } = require('./attendance-model');
const { AttendanceReminder } = require('./attendance-reminder-model');
const { formatDateYMD } = require('./attendance-validator');
const {
  MAX_BULK_ALERTS,
  validateAbsentListQuery,
  validateSingleAlertInput,
  validateBulkAlertInput,
} = require('./attendance-reminder-validator');
const { paginateArray } = require('../../utils/pagination');

function buildAbsentAlertMessage(student, className, dateObj) {
  const parentOrStudent = student.parent_name || student.student_name;
  const cls = className || student.class_name || '';
  const dateStr = formatDateYMD(dateObj);
  const schoolName = process.env.SCHOOL_NAME || 'School CRM Academy';
  return `Hello ${parentOrStudent}, ${student.student_name} (Class ${cls}) was absent from school on ${dateStr}. Please let us know the reason. - ${schoolName}`;
}

function getTodaySentRange(now = new Date()) {
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  return { startOfDay, endOfDay };
}

function createAttendanceReminderController({
  AttendanceReminderModel = AttendanceReminder,
  AttendanceModel = Attendance,
  StudentModel = Student,
} = {}) {
  async function getAbsentList(req, res) {
    try {
      const validation = validateAbsentListQuery(req.query);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: validation.errors[0],
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      const { date, className, search } = validation.sanitized;
      const attendanceFilter = { date, status: 'Absent' };
      if (className) {
        attendanceFilter.className = className;
      }

      const studentCountFilter = { status: 'active' };
      if (className) {
        studentCountFilter.class_name = className;
      }

      const { startOfDay, endOfDay } = getTodaySentRange();

      const [absentAttendances, totalStudents, sentTodayCount] = await Promise.all([
        AttendanceModel.find(attendanceFilter),
        StudentModel.countDocuments(studentCountFilter),
        AttendanceReminderModel.countDocuments({
          status: 'Sent',
          sentAt: { $gte: startOfDay, $lte: endOfDay },
        }),
      ]);

      if (!Array.isArray(absentAttendances) || absentAttendances.length === 0) {
        const { data: emptyData, pagination } = paginateArray([], req.query);
        return res.status(200).json({
          success: true,
          date: formatDateYMD(date),
          data: emptyData,
          pagination,
          stats: {
            totalAbsent: 0,
            alertSentToday: sentTodayCount,
            pendingAlert: 0,
            totalStudents,
          },
        });
      }

      const studentIds = absentAttendances.map((a) => a.studentId);
      const [students, reminders] = await Promise.all([
        StudentModel.find({ _id: { $in: studentIds } }),
        AttendanceReminderModel.find({
          studentId: { $in: studentIds },
          status: 'Sent',
        }).sort({ sentAt: -1 }),
      ]);

      const studentMap = new Map();
      for (const s of students || []) {
        studentMap.set(String(s._id), s);
      }

      const lastAlertByStudent = new Map();
      const alertedForDateSet = new Set();
      const targetTime = date.getTime();

      for (const rem of reminders || []) {
        const key = String(rem.studentId);
        const sentTime = new Date(rem.sentAt || rem.created_at || 0).getTime();
        const existing = lastAlertByStudent.get(key);
        if (!existing || sentTime > existing.time) {
          lastAlertByStudent.set(key, { time: sentTime, sentAt: rem.sentAt || rem.created_at });
        }
        if (rem.date && new Date(rem.date).getTime() === targetTime) {
          alertedForDateSet.add(key);
        }
      }

      const allAbsentRows = [];
      let pendingAlertCount = 0;

      for (const att of absentAttendances) {
        const key = String(att.studentId);
        const student = studentMap.get(key);
        if (!student) continue;

        const alertedToday = alertedForDateSet.has(key);
        if (!alertedToday) {
          pendingAlertCount += 1;
        }

        const lastAlert = lastAlertByStudent.get(key);
        allAbsentRows.push({
          _id: student._id,
          studentId: student._id,
          attendanceId: att._id,
          student_name: student.student_name,
          admission_no: student.admission_no,
          class_name: att.className || student.class_name,
          section: student.section || '',
          parent_name: student.parent_name || '',
          mobile: student.mobile || '',
          date: formatDateYMD(date),
          status: att.status,
          lastAlertDate: lastAlert ? lastAlert.sentAt : null,
          alertedToday,
        });
      }

      allAbsentRows.sort((a, b) => a.student_name.localeCompare(b.student_name));

      const filteredRows = search
        ? allAbsentRows.filter((row) => {
            const q = search.toLowerCase();
            return (
              row.student_name.toLowerCase().includes(q) ||
              (row.admission_no && row.admission_no.toLowerCase().includes(q)) ||
              (row.mobile && row.mobile.includes(q))
            );
          })
        : allAbsentRows;

      const { data, pagination } = paginateArray(filteredRows, req.query);

      return res.status(200).json({
        success: true,
        date: formatDateYMD(date),
        data,
        pagination,
        stats: {
          totalAbsent: allAbsentRows.length,
          alertSentToday: sentTodayCount,
          pendingAlert: pendingAlertCount,
          totalStudents,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Absent list lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Absent list lane me error aaya',
        },
      });
    }
  }

  async function sendAlertToStudent(req, res) {
    try {
      const validation = validateSingleAlertInput(req.params.studentId, req.body);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: validation.errors[0],
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      const { studentId, date, message: customMessage, channel } = validation.sanitized;
      const student = await StudentModel.findById(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }

      const attendance = await AttendanceModel.findOne({
        studentId: student._id,
        date,
      });

      if (!attendance) {
        return res.status(400).json({
          success: false,
          message: 'Attendance has not been marked for this student.',
          error: {
            code: 'ATTENDANCE_NOT_FOUND',
            message: 'Attendance has not been marked for this student.',
          },
        });
      }

      if (attendance.status !== 'Absent') {
        return res.status(400).json({
          success: false,
          message: 'Cannot send an absent alert to a present student.',
          error: {
            code: 'STUDENT_NOT_ABSENT',
            message: 'Cannot send an absent alert to a present student.',
          },
        });
      }

      const existingAlert = await AttendanceReminderModel.findOne({
        studentId: student._id,
        date,
        status: 'Sent',
      });

      if (existingAlert) {
        return res.status(400).json({
          success: false,
          message: 'Alert has already been sent today.',
          error: {
            code: 'DUPLICATE_ALERT_TODAY',
            message: 'Alert has already been sent today.',
          },
        });
      }

      const sentBy =
        (req.user && (req.user.name || req.user.email || req.user.role)) || 'system';
      const finalMessage =
        customMessage || buildAbsentAlertMessage(student, attendance.className, date);

      const cleanMobile = String(student.mobile || '').trim();
      if (!/^\d{10}$/.test(cleanMobile)) {
        await AttendanceReminderModel.create({
          studentId: student._id,
          attendanceId: attendance._id,
          date,
          message: finalMessage,
          channel,
          status: 'Failed',
          sentAt: new Date(),
          sentBy: String(sentBy),
        });
        return res.status(400).json({
          success: false,
          message: 'Parent mobile number must be 10 digits.',
          error: {
            code: 'INVALID_MOBILE',
            message: 'Parent mobile number must be 10 digits.',
          },
        });
      }

      const sentAt = new Date();
      // MVP: Log WhatsApp alert instead of calling external WhatsApp API
      console.log(
        `[WhatsApp Absent Alert] To: ${cleanMobile} | Student: ${student.student_name} (${student.admission_no}) | Date: ${formatDateYMD(date)} | Message: ${finalMessage}`
      );

      const reminder = await AttendanceReminderModel.create({
        studentId: student._id,
        attendanceId: attendance._id,
        date,
        message: finalMessage,
        channel,
        status: 'Sent',
        sentAt,
        sentBy: String(sentBy),
      });

      return res.status(201).json({
        success: true,
        message: 'Alert sent successfully.',
        data: reminder,
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to send alert.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to send alert.',
        },
      });
    }
  }

  async function sendBulkAlerts(req, res) {
    try {
      const validation = validateBulkAlertInput(req.body);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: validation.errors[0],
          error: {
            code: 'VALIDATION_ERROR',
            message: validation.errors[0],
            details: validation.errors,
          },
        });
      }

      const { date, className, studentIds, message: customMessage, channel } = validation.sanitized;

      const attendanceFilter = { date, status: 'Absent' };
      if (className) {
        attendanceFilter.className = className;
      }
      if (Array.isArray(studentIds) && studentIds.length > 0) {
        attendanceFilter.studentId = { $in: studentIds };
      }

      const absentAttendances = await AttendanceModel.find(attendanceFilter);
      if (!Array.isArray(absentAttendances) || absentAttendances.length === 0) {
        return res.status(200).json({
          success: true,
          message: 'Alert sent to 0 students.',
          data: {
            sentCount: 0,
            skippedCount: 0,
            reminders: [],
            skipped: [],
          },
        });
      }

      const absentStudentIds = absentAttendances.map((a) => a.studentId);
      const [students, existingAlerts] = await Promise.all([
        StudentModel.find({ _id: { $in: absentStudentIds } }),
        AttendanceReminderModel.find({
          studentId: { $in: absentStudentIds },
          date,
          status: 'Sent',
        }),
      ]);

      const studentMap = new Map();
      for (const s of students || []) {
        studentMap.set(String(s._id), s);
      }

      const alreadyAlertedSet = new Set(
        (existingAlerts || []).map((a) => String(a.studentId))
      );

      const eligible = [];
      const skipped = [];

      for (const att of absentAttendances) {
        const key = String(att.studentId);
        const student = studentMap.get(key);
        if (!student) continue;

        if (alreadyAlertedSet.has(key)) {
          skipped.push({
            studentId: student._id,
            student_name: student.student_name,
            reason: 'Alert has already been sent today.',
          });
          continue;
        }

        if (eligible.length < MAX_BULK_ALERTS) {
          eligible.push({ attendance: att, student });
        } else {
          skipped.push({
            studentId: student._id,
            student_name: student.student_name,
            reason: `Max ${MAX_BULK_ALERTS} limit`,
          });
        }
      }

      const sentBy =
        (req.user && (req.user.name || req.user.email || req.user.role)) || 'system';
      const reminders = [];

      for (const { attendance, student } of eligible) {
        const finalMessage =
          customMessage || buildAbsentAlertMessage(student, attendance.className, date);
        const cleanMobile = String(student.mobile || '').trim();

        if (!/^\d{10}$/.test(cleanMobile)) {
          await AttendanceReminderModel.create({
            studentId: student._id,
            attendanceId: attendance._id,
            date,
            message: finalMessage,
            channel,
            status: 'Failed',
            sentAt: new Date(),
            sentBy: String(sentBy),
          });
          skipped.push({
            studentId: student._id,
            student_name: student.student_name,
            reason: 'Parent mobile number must be 10 digits.',
          });
          continue;
        }

        const sentAt = new Date();
        console.log(
          `[WhatsApp Bulk Absent Alert] To: ${cleanMobile} | Student: ${student.student_name} (${student.admission_no}) | Date: ${formatDateYMD(date)} | Message: ${finalMessage}`
        );

        const created = await AttendanceReminderModel.create({
          studentId: student._id,
          attendanceId: attendance._id,
          date,
          message: finalMessage,
          channel,
          status: 'Sent',
          sentAt,
          sentBy: String(sentBy),
        });
        reminders.push(created);
      }

      return res.status(200).json({
        success: true,
        message: `Alert sent to ${reminders.length} student(s).`,
        data: {
          sentCount: reminders.length,
          skippedCount: skipped.length,
          reminders,
          skipped,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to send bulk alerts.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to send bulk alerts.',
        },
      });
    }
  }

  async function getAlertHistory(req, res) {
    try {
      const studentId = req.query.studentId ? String(req.query.studentId).trim() : '';
      const filter = {};
      if (studentId) {
        filter.studentId = studentId;
      }

      const history = await AttendanceReminderModel.find(filter)
        .populate('studentId', 'student_name admission_no class_name section mobile')
        .sort({ sentAt: -1, created_at: -1 });

      const { data, pagination } = paginateArray(history, req.query);

      return res.status(200).json({
        success: true,
        data,
        pagination,
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid student ID.',
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid student ID.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Alert history lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Alert history lane me error aaya',
        },
      });
    }
  }

  return {
    getAbsentList,
    sendAlertToStudent,
    sendBulkAlerts,
    getAlertHistory,
  };
}

module.exports = {
  createAttendanceReminderController,
  buildAbsentAlertMessage,
};

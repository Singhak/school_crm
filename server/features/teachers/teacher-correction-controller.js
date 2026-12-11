const { Teacher } = require('./teacher-model');
const {
  TeacherAttendance,
  TEACHER_ATTENDANCE_STATUSES,
} = require('./teacher-attendance-model');
const {
  formatDateYMD,
  getTodayDateOnly,
  normalizeDateOnly,
} = require('../attendance/attendance-validator');
const { paginateArray } = require('../../utils/pagination');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getRecordTimestamp(rec) {
  const raw = rec.correctedAt || rec.created_at || rec.markedAt || 0;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function resolveEffectiveTeacherAttendance(records = []) {
  const byKey = new Map();

  for (const rec of records) {
    const dateKey =
      rec.date instanceof Date
        ? formatDateYMD(rec.date)
        : formatDateYMD(new Date(rec.date));
    const key = `${String(rec.teacherId)}|${dateKey}`;
    const list = byKey.get(key) || [];
    list.push(rec);
    byKey.set(key, list);
  }

  const effective = [];
  for (const list of byKey.values()) {
    if (list.length === 1) {
      effective.push(list[0]);
      continue;
    }

    const sorted = list.slice().sort((a, b) => {
      const aType = a.type === 'correction' ? 1 : 0;
      const bType = b.type === 'correction' ? 1 : 0;
      if (aType !== bType) return aType - bType;
      return getRecordTimestamp(a) - getRecordTimestamp(b);
    });
    effective.push(sorted[sorted.length - 1]);
  }

  return effective;
}

function computeStats(records = []) {
  const effective = resolveEffectiveTeacherAttendance(records);
  const totalDays = effective.length;
  let present = 0;
  let absent = 0;
  let late = 0;
  let leave = 0;

  for (const rec of effective) {
    if (rec.status === 'Present') present += 1;
    else if (rec.status === 'Absent') absent += 1;
    else if (rec.status === 'Late') late += 1;
    else if (rec.status === 'Leave') leave += 1;
  }

  const percentage = totalDays > 0 ? Number(((present / totalDays) * 100).toFixed(2)) : 0;
  return { totalDays, present, absent, late, leave, percentage };
}

function createTeacherCorrectionController({
  TeacherModel = Teacher,
  TeacherAttendanceModel = TeacherAttendance,
} = {}) {
  async function getReportSummary(req, res) {
    try {
      const rawDate = String(req.query.date || '').trim();
      const subject = String(req.query.subject || '').trim();

      let targetDate = getTodayDateOnly();
      if (rawDate) {
        const parsed = normalizeDateOnly(rawDate);
        if (!parsed) {
          return res.status(400).json({
            success: false,
            message: 'Please select a valid date (YYYY-MM-DD).',
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Please select a valid date (YYYY-MM-DD).',
            },
          });
        }
        targetDate = parsed;
      }

      const teacherFilter = {};
      if (subject) {
        teacherFilter.subjects = new RegExp(`^${escapeRegex(subject)}$`, 'i');
      }

      const teachers = await TeacherModel.find(teacherFilter).sort({ name: 1 });
      const teacherIds = teachers.map((t) => t._id);

      const totalTeachers = teachers.length;
      let activeTeachers = 0;
      let inactiveTeachers = 0;
      for (const t of teachers) {
        if (t.status === 'Inactive') inactiveTeachers += 1;
        else activeTeachers += 1;
      }

      const [rawDayRecords, rawAllRecords] = teacherIds.length
        ? await Promise.all([
            TeacherAttendanceModel.find({
              teacherId: { $in: teacherIds },
              date: targetDate,
            }),
            TeacherAttendanceModel.find({
              teacherId: { $in: teacherIds },
            }),
          ])
        : [[], []];

      const effectiveDayRecords = resolveEffectiveTeacherAttendance(rawDayRecords);
      const dayStatusByTeacher = new Map();

      let presentToday = 0;
      let absentToday = 0;
      let lateToday = 0;
      let onLeaveToday = 0;

      for (const rec of effectiveDayRecords) {
        dayStatusByTeacher.set(String(rec.teacherId), rec.status);
        if (rec.status === 'Present') presentToday += 1;
        else if (rec.status === 'Absent') absentToday += 1;
        else if (rec.status === 'Late') lateToday += 1;
        else if (rec.status === 'Leave') onLeaveToday += 1;
      }

      const recordsByTeacher = new Map();
      for (const rec of rawAllRecords) {
        const tid = String(rec.teacherId);
        const list = recordsByTeacher.get(tid) || [];
        list.push(rec);
        recordsByTeacher.set(tid, list);
      }

      const teacherRows = teachers.map((t) => {
        const tid = String(t._id);
        const stats = computeStats(recordsByTeacher.get(tid) || []);
        return {
          _id: t._id,
          name: t.name,
          mobile: t.mobile,
          subjects: Array.isArray(t.subjects) ? t.subjects : [],
          status: t.status,
          todayStatus: dayStatusByTeacher.get(tid) || 'Not Marked',
          totalDays: stats.totalDays,
          present: stats.present,
          absent: stats.absent,
          late: stats.late,
          leave: stats.leave,
          percentage: stats.percentage,
        };
      });

      return res.status(200).json({
        success: true,
        data: {
          date: formatDateYMD(targetDate),
          subject,
          totalTeachers,
          activeTeachers,
          inactiveTeachers,
          presentToday,
          absentToday,
          lateToday,
          onLeaveToday,
          teachers: teacherRows,
        },
        message: 'Teacher report summary',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Teacher report lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Teacher report lane me error aaya',
        },
      });
    }
  }

  async function getLedger(req, res) {
    try {
      const teacherId = String(req.query.teacherId || '').trim();
      if (!teacherId) {
        return res.status(400).json({
          success: false,
          message: 'Teacher ID is required.',
          error: { code: 'VALIDATION_ERROR', message: 'Teacher ID is required.' },
        });
      }

      const teacher = await TeacherModel.findById(teacherId);
      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: 'Teacher not found.',
          error: { code: 'NOT_FOUND', message: 'Teacher not found.' },
        });
      }

      const rawRecords = await TeacherAttendanceModel.find({ teacherId });
      const sorted = rawRecords.slice().sort((a, b) => {
        const aDate = new Date(a.date).getTime();
        const bDate = new Date(b.date).getTime();
        if (aDate !== bDate) return aDate - bDate;

        const aType = a.type === 'correction' ? 1 : 0;
        const bType = b.type === 'correction' ? 1 : 0;
        if (aType !== bType) return aType - bType;

        return getRecordTimestamp(a) - getRecordTimestamp(b);
      });

      const originalById = new Map();
      const originalByDate = new Map();
      for (const rec of sorted) {
        if (rec.type !== 'correction') {
          originalById.set(String(rec._id), rec);
          originalByDate.set(formatDateYMD(new Date(rec.date)), rec);
        }
      }

      const entries = sorted.map((rec) => {
        const dateStr = formatDateYMD(new Date(rec.date));
        const isCorrection = rec.type === 'correction';
        const linkedOrig =
          (rec.linkedId && originalById.get(String(rec.linkedId))) ||
          originalByDate.get(dateStr);

        return {
          _id: rec._id,
          teacherId: rec.teacherId,
          date: dateStr,
          type: isCorrection ? 'correction' : 'original',
          originalStatus: isCorrection
            ? rec.originalStatus || (linkedOrig ? linkedOrig.status : '-')
            : rec.status,
          newStatus: rec.status,
          status: rec.status,
          reason: rec.reason || '',
          markedBy: rec.markedBy || 'Admin',
          markedAt: rec.markedAt || rec.created_at || null,
          correctedBy: isCorrection ? rec.correctedBy || rec.markedBy || 'Admin' : '-',
          correctedAt: isCorrection
            ? rec.correctedAt || rec.markedAt || rec.created_at || null
            : rec.markedAt || rec.created_at || null,
          linkedId: rec.linkedId || null,
        };
      });

      const history = entries
        .filter((e) => e.type === 'correction')
        .slice()
        .sort((a, b) => getRecordTimestamp(b) - getRecordTimestamp(a));

      const stats = computeStats(sorted);
      const { data: pagedEntries, pagination } = paginateArray(entries, req.query);

      return res.status(200).json({
        success: true,
        data: {
          teacher: {
            _id: teacher._id,
            name: teacher.name,
            mobile: teacher.mobile,
            subjects: Array.isArray(teacher.subjects) ? teacher.subjects : [],
            qualification: teacher.qualification || '',
            status: teacher.status,
          },
          stats,
          entries: pagedEntries,
          history,
          pagination,
        },
        pagination,
        message: 'Teacher attendance ledger',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid teacher ID.',
          error: { code: 'VALIDATION_ERROR', message: 'Invalid teacher ID.' },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Teacher ledger lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Teacher ledger lane me error aaya',
        },
      });
    }
  }

  async function createCorrection(req, res) {
    try {
      const body = req.body || {};
      const reason = String(body.reason || '').trim();
      if (!reason) {
        return res.status(400).json({
          success: false,
          message: 'Reason required for correction',
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Reason required for correction',
          },
        });
      }

      const newStatus = String(body.newStatus || body.status || '').trim();
      if (!TEACHER_ATTENDANCE_STATUSES.includes(newStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid status (Present, Absent, Late, or Leave).',
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please select a valid status (Present, Absent, Late, or Leave).',
          },
        });
      }

      const lookupId = String(
        body.linkedId || body.attendanceId || body.linkedAttendanceId || ''
      ).trim();
      const teacherId = String(body.teacherId || '').trim();
      const normalizedDate = body.date ? normalizeDateOnly(body.date) : null;

      let original = null;

      if (lookupId) {
        const found = await TeacherAttendanceModel.findOne({ _id: lookupId });
        if (found) {
          if (found.type === 'correction' && found.linkedId) {
            original =
              (await TeacherAttendanceModel.findOne({ _id: found.linkedId })) || found;
          } else {
            original = found;
          }
        }
      }

      if (!original && teacherId && normalizedDate) {
        const sameDayRecords = await TeacherAttendanceModel.find({
          teacherId,
          date: normalizedDate,
        });
        original =
          sameDayRecords.find((r) => r.type !== 'correction') || sameDayRecords[0] || null;
      }

      if (!original) {
        return res.status(404).json({
          success: false,
          message: 'Original teacher attendance record not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Original teacher attendance record not found.',
          },
        });
      }

      const sameDayAll = await TeacherAttendanceModel.find({
        teacherId: original.teacherId,
        date: original.date,
      });
      const effectiveList = resolveEffectiveTeacherAttendance(sameDayAll);
      const currentEffective = effectiveList[0] || original;

      const correctedBy = String(
        body.correctedBy ||
          (req.user && (req.user.name || req.user.email || req.user.role || req.user.id)) ||
          'Admin'
      ).trim();

      const now = new Date();
      const saved = await TeacherAttendanceModel.create({
        teacherId: original.teacherId,
        date: original.date,
        status: newStatus,
        type: 'correction',
        linkedId: original._id,
        originalStatus: currentEffective.status,
        reason,
        markedBy: correctedBy,
        markedAt: now,
        correctedBy,
        correctedAt: now,
      });

      return res.status(201).json({
        success: true,
        data: saved,
        message: 'Teacher attendance correction saved successfully.',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid ID.',
          error: { code: 'VALIDATION_ERROR', message: 'Invalid ID.' },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to save teacher correction.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to save teacher correction.',
        },
      });
    }
  }

  async function getCorrectionHistory(req, res) {
    try {
      const teacherId = String(req.query.teacherId || '').trim();
      const filter = { type: 'correction' };
      if (teacherId) {
        filter.teacherId = teacherId;
      }

      const records = await TeacherAttendanceModel.find(filter)
        .populate('teacherId', 'name mobile subjects status')
        .sort({ correctedAt: -1, created_at: -1 });
      const { data, pagination } = paginateArray(records, req.query);

      return res.status(200).json({
        success: true,
        data,
        pagination,
        message: 'Teacher correction history',
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid teacher ID.',
          error: { code: 'VALIDATION_ERROR', message: 'Invalid teacher ID.' },
        });
      }
      return res.status(500).json({
        success: false,
        message: err.message || 'Correction history lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Correction history lane me error aaya',
        },
      });
    }
  }

  return {
    getReportSummary,
    getLedger,
    createCorrection,
    getCorrectionHistory,
  };
}

module.exports = {
  createTeacherCorrectionController,
  resolveEffectiveTeacherAttendance,
};

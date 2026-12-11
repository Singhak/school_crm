const { Student } = require('../student/student-model');
const { Attendance, ATTENDANCE_STATUSES } = require('./attendance-model');
const { formatDateYMD, normalizeDateOnly } = require('./attendance-validator');
const { getRecordTimestamp, resolveEffectiveAttendance } = require('./attendance-utils');
const { paginateArray } = require('../../utils/pagination');

function computeLedgerStats(records = []) {
  const effective = resolveEffectiveAttendance(records);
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

async function findStudentById(StudentModel, studentId) {
  if (typeof StudentModel.findById === 'function') {
    return StudentModel.findById(studentId);
  }
  if (typeof StudentModel.findOne === 'function') {
    return StudentModel.findOne({ _id: studentId });
  }
  return null;
}

async function insertCorrectionDoc(AttendanceModel, doc) {
  if (typeof AttendanceModel.create === 'function') {
    return AttendanceModel.create(doc);
  }
  const inserted = await AttendanceModel.insertMany([doc]);
  return inserted[0];
}

function createAttendanceCorrectionController({
  AttendanceModel = Attendance,
  StudentModel = Student,
} = {}) {
  async function getLedger(req, res) {
    try {
      const studentId = String(req.query.studentId || '').trim();
      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: 'Student ID is required.',
          error: { code: 'VALIDATION_ERROR', message: 'Student ID is required.' },
        });
      }

      const student = await findStudentById(StudentModel, studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
          error: { code: 'NOT_FOUND', message: 'Student not found.' },
        });
      }

      const rawRecords = await AttendanceModel.find({ studentId });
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
          (rec.linkedAttendanceId && originalById.get(String(rec.linkedAttendanceId))) ||
          originalByDate.get(dateStr);

        return {
          _id: rec._id,
          studentId: rec.studentId,
          className: rec.className,
          date: dateStr,
          type: isCorrection ? 'correction' : 'original',
          originalStatus: isCorrection
            ? rec.originalStatus || (linkedOrig ? linkedOrig.status : '-')
            : rec.status,
          newStatus: rec.status,
          status: rec.status,
          reason: rec.reason || '',
          markedBy: rec.markedBy || 'Teacher',
          markedAt: rec.markedAt || rec.created_at || null,
          correctedBy: isCorrection ? rec.correctedBy || rec.markedBy || 'Admin' : '-',
          correctedAt: isCorrection
            ? rec.correctedAt || rec.markedAt || rec.created_at || null
            : rec.markedAt || rec.created_at || null,
          linkedAttendanceId: rec.linkedAttendanceId || null,
        };
      });

      const history = entries
        .filter((e) => e.type === 'correction')
        .slice()
        .sort((a, b) => getRecordTimestamp(b) - getRecordTimestamp(a));

      const stats = computeLedgerStats(sorted);
      const { data: pagedEntries, pagination } = paginateArray(entries, req.query);

      return res.status(200).json({
        success: true,
        data: {
          student: {
            _id: student._id,
            student_name: student.student_name,
            admission_no: student.admission_no || '',
            class_name: student.class_name || '',
            section: student.section || '',
            roll_no: student.roll_no || '',
          },
          stats,
          entries: pagedEntries,
          history,
          pagination,
        },
        pagination,
        message: 'Attendance ledger',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Attendance ledger lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Attendance ledger lane me error aaya',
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
      if (!ATTENDANCE_STATUSES.includes(newStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid status (Present, Absent, Late, or Leave).',
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please select a valid status (Present, Absent, Late, or Leave).',
          },
        });
      }

      const lookupId = String(body.attendanceId || body.linkedAttendanceId || '').trim();
      const studentId = String(body.studentId || '').trim();
      const normalizedDate = body.date ? normalizeDateOnly(body.date) : null;

      let original = null;

      if (lookupId) {
        const found = await AttendanceModel.findOne({ _id: lookupId });
        if (found) {
          if (found.type === 'correction' && found.linkedAttendanceId) {
            original =
              (await AttendanceModel.findOne({ _id: found.linkedAttendanceId })) || found;
          } else {
            original = found;
          }
        }
      }

      if (!original && studentId && normalizedDate) {
        const sameDayRecords = await AttendanceModel.find({
          studentId,
          date: normalizedDate,
        });
        original =
          sameDayRecords.find((r) => r.type !== 'correction') || sameDayRecords[0] || null;
      }

      if (!original) {
        return res.status(404).json({
          success: false,
          message: 'Original attendance record not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Original attendance record not found.',
          },
        });
      }

      const sameDayAll = await AttendanceModel.find({
        studentId: original.studentId,
        date: original.date,
      });
      const effectiveList = resolveEffectiveAttendance(sameDayAll);
      const currentEffective = effectiveList[0] || original;

      const correctedBy = String(
        body.correctedBy ||
          (req.user && (req.user.name || req.user.email || req.user.role || req.user.id)) ||
          'Admin'
      ).trim();

      const now = new Date();
      const correctionDoc = {
        studentId: original.studentId,
        className: original.className,
        date: original.date,
        status: newStatus,
        type: 'correction',
        linkedAttendanceId: original._id,
        originalStatus: currentEffective.status,
        reason,
        markedBy: correctedBy,
        markedAt: now,
        correctedBy,
        correctedAt: now,
      };

      const saved = await insertCorrectionDoc(AttendanceModel, correctionDoc);

      return res.status(201).json({
        success: true,
        message: 'Attendance correction saved successfully.',
        data: {
          _id: saved._id,
          studentId: saved.studentId,
          className: saved.className,
          date: formatDateYMD(new Date(saved.date)),
          type: 'correction',
          originalStatus: saved.originalStatus,
          newStatus: saved.status,
          status: saved.status,
          reason: saved.reason,
          correctedBy: saved.correctedBy,
          correctedAt: saved.correctedAt,
          linkedAttendanceId: saved.linkedAttendanceId,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to save attendance correction.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to save attendance correction.',
        },
      });
    }
  }

  async function getCorrectionHistory(req, res) {
    try {
      const studentId = String(req.query.studentId || '').trim();
      const filter = { type: 'correction' };
      if (studentId) {
        filter.studentId = studentId;
      }

      const corrections = await AttendanceModel.find(filter);
      const sorted = corrections
        .slice()
        .sort((a, b) => getRecordTimestamp(b) - getRecordTimestamp(a));

      const records = sorted.map((rec) => ({
        _id: rec._id,
        studentId: rec.studentId,
        className: rec.className,
        date: formatDateYMD(new Date(rec.date)),
        type: 'correction',
        originalStatus: rec.originalStatus || '-',
        newStatus: rec.status,
        status: rec.status,
        reason: rec.reason || '',
        correctedBy: rec.correctedBy || rec.markedBy || 'Admin',
        correctedAt: rec.correctedAt || rec.markedAt || rec.created_at || null,
        linkedAttendanceId: rec.linkedAttendanceId || null,
      }));

      const { data: pagedRecords, pagination } = paginateArray(records, req.query);

      return res.status(200).json({
        success: true,
        data: {
          total: records.length,
          records: pagedRecords,
          pagination,
        },
        pagination,
        message: 'Attendance correction history',
      });
    } catch (err) {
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

  function blockDeleteAttendance(_req, res) {
    return res.status(405).json({
      success: false,
      message: 'Deletion is not allowed. Only correction entries are permitted.',
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Deletion is not allowed. Only correction entries are permitted.',
      },
    });
  }

  return {
    getLedger,
    createCorrection,
    getCorrectionHistory,
    blockDeleteAttendance,
  };
}

module.exports = {
  createAttendanceCorrectionController,
  computeLedgerStats,
};

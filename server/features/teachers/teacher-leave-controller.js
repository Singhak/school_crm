const { Teacher } = require('./teacher-model');
const { TeacherAttendance } = require('./teacher-attendance-model');
const { TeacherLeave, TEACHER_LEAVE_STATUSES } = require('./teacher-leave-model');
const { isTeacherRole, resolveTeacherIds, sendScopeForbidden } = require('../../middlewares/teacher-scope');
const {
  enumerateDateRange,
  validateApplyTeacherLeave,
  validateRejectTeacherLeave,
} = require('./teacher-leave-validator');
const { paginateArray } = require('../../utils/pagination');

function buildLeaveStats(leaves) {
  let pending = 0;
  let approved = 0;
  let rejected = 0;

  for (const l of leaves) {
    if (l.status === 'Pending') pending += 1;
    else if (l.status === 'Approved') approved += 1;
    else if (l.status === 'Rejected') rejected += 1;
  }

  return {
    total: leaves.length,
    pending,
    approved,
    rejected,
  };
}

function createTeacherLeaveController({
  TeacherLeaveModel = TeacherLeave,
  TeacherAttendanceModel = TeacherAttendance,
  TeacherModel = Teacher,
} = {}) {
  async function applyTeacherLeave(req, res) {
    try {
      const validation = validateApplyTeacherLeave(req.body);
      if (!validation.valid) {
        const message = validation.errors[0];
        return res.status(400).json({
          success: false,
          message,
          error: {
            code: 'VALIDATION_ERROR',
            message,
            details: validation.errors,
          },
        });
      }

      const { teacherId, fromDate, toDate, reason, appliedBy } = validation.sanitized;

      if (isTeacherRole(req)) {
        const teacherIds = await resolveTeacherIds(req, { TeacherModel });
        if (!teacherIds.includes(String(teacherId))) {
          return sendScopeForbidden(res, 'You can only apply leave for your own profile.');
        }
      }

      const teacher = await TeacherModel.findById(teacherId);
      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: 'Teacher not found.',
          error: { code: 'TEACHER_NOT_FOUND', message: 'Teacher not found.' },
        });
      }

      const overlapping = await TeacherLeaveModel.findOne({
        teacherId,
        status: { $in: ['Pending', 'Approved'] },
        fromDate: { $lte: toDate },
        toDate: { $gte: fromDate },
      });

      if (overlapping) {
        return res.status(400).json({
          success: false,
          message: 'A leave request already exists for this date.',
          error: {
            code: 'OVERLAPPING_LEAVE',
            message: 'A leave request already exists for this date.',
          },
        });
      }

      const actor =
        (req.body && String(req.body.appliedBy || '').trim()) ||
        (req.user && req.user.name) ||
        appliedBy;

      const created = await TeacherLeaveModel.create({
        teacherId,
        fromDate,
        toDate,
        reason,
        status: 'Pending',
        appliedBy: actor,
      });

      return res.status(201).json({
        success: true,
        data: created,
        message: 'Leave application submitted.',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to apply for leave.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to apply for leave.',
        },
      });
    }
  }

  async function getTeacherLeaves(req, res) {
    try {
      const teacherId = String(req.query.teacherId || '').trim();
      const status = String(req.query.status || '').trim();

      const filter = {};
      if (isTeacherRole(req)) {
        const teacherIds = await resolveTeacherIds(req, { TeacherModel });
        if (teacherIds.length === 0) {
          return res.status(200).json({
            success: true,
            data: [],
            stats: buildLeaveStats([]),
            message: 'Teacher leave list',
          });
        }
        filter.teacherId = { $in: teacherIds };
      } else if (teacherId) {
        filter.teacherId = teacherId;
      }
      if (status && TEACHER_LEAVE_STATUSES.includes(status)) {
        filter.status = status;
      }

      const leaves = await TeacherLeaveModel.find(filter)
        .populate('teacherId', 'name mobile subjects qualification status')
        .sort({ created_at: -1 });

      const statsFilter = {};
      if (filter.teacherId) statsFilter.teacherId = filter.teacherId;
      const allLeaves =
        Object.keys(filter).length === 0
          ? leaves
          : await TeacherLeaveModel.find(statsFilter);
      const stats = buildLeaveStats(allLeaves);
      const { data, pagination } = paginateArray(leaves, req.query);

      return res.status(200).json({
        success: true,
        data,
        stats,
        pagination,
        message: 'Teacher leave list',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Leave list lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Leave list lane me error aaya',
        },
      });
    }
  }

  async function approveTeacherLeave(req, res) {
    try {
      const leave = await TeacherLeaveModel.findById(req.params.id);
      if (!leave) {
        return res.status(404).json({
          success: false,
          message: 'Leave record not found.',
          error: { code: 'LEAVE_NOT_FOUND', message: 'Leave record not found.' },
        });
      }

      if (leave.status === 'Rejected') {
        return res.status(400).json({
          success: false,
          message: 'Cannot approve a rejected leave.',
          error: {
            code: 'INVALID_STATUS_TRANSITION',
            message: 'Cannot approve a rejected leave.',
          },
        });
      }

      if (leave.status === 'Approved') {
        return res.status(400).json({
          success: false,
          message: 'Leave is already approved.',
          error: {
            code: 'ALREADY_APPROVED',
            message: 'Leave is already approved.',
          },
        });
      }

      const actor =
        (req.body && String(req.body.approvedBy || '').trim()) ||
        (req.user && req.user.name) ||
        'Admin';

      leave.status = 'Approved';
      leave.approvedBy = actor;
      leave.approvedAt = new Date();
      await leave.save();

      const leaveDates = enumerateDateRange(leave.fromDate, leave.toDate);

      for (const targetDate of leaveDates) {
        const existing = await TeacherAttendanceModel.findOne({
          teacherId: leave.teacherId,
          date: targetDate,
        });

        if (existing) {
          existing.status = 'Leave';
          existing.markedBy = actor;
          existing.markedAt = new Date();
          await existing.save();
        } else {
          await TeacherAttendanceModel.create({
            teacherId: leave.teacherId,
            date: targetDate,
            status: 'Leave',
            markedBy: actor,
            markedAt: new Date(),
          });
        }
      }

      return res.status(200).json({
        success: true,
        data: leave,
        message: 'Leave approved and attendance marked as Leave.',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to approve leave.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to approve leave.',
        },
      });
    }
  }

  async function rejectTeacherLeave(req, res) {
    try {
      const validation = validateRejectTeacherLeave(req.body);
      if (!validation.valid) {
        const message = validation.errors[0];
        return res.status(400).json({
          success: false,
          message,
          error: {
            code: 'VALIDATION_ERROR',
            message,
            details: validation.errors,
          },
        });
      }

      const leave = await TeacherLeaveModel.findById(req.params.id);
      if (!leave) {
        return res.status(404).json({
          success: false,
          message: 'Leave record not found.',
          error: { code: 'LEAVE_NOT_FOUND', message: 'Leave record not found.' },
        });
      }

      if (leave.status === 'Approved') {
        return res.status(400).json({
          success: false,
          message: 'Cannot reject an approved leave.',
          error: {
            code: 'INVALID_STATUS_TRANSITION',
            message: 'Cannot reject an approved leave.',
          },
        });
      }

      if (leave.status === 'Rejected') {
        return res.status(400).json({
          success: false,
          message: 'Leave is already rejected.',
          error: {
            code: 'ALREADY_REJECTED',
            message: 'Leave is already rejected.',
          },
        });
      }

      const actor =
        (req.body && String(req.body.approvedBy || '').trim()) ||
        (req.user && req.user.name) ||
        'Admin';

      leave.status = 'Rejected';
      leave.rejectReason = validation.sanitized.reason;
      leave.approvedBy = actor;
      leave.rejectedAt = new Date();
      await leave.save();

      return res.status(200).json({
        success: true,
        data: leave,
        message: 'Leave rejected.',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Unable to reject leave.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to reject leave.',
        },
      });
    }
  }

  return {
    applyTeacherLeave,
    getTeacherLeaves,
    approveTeacherLeave,
    rejectTeacherLeave,
  };
}

module.exports = {
  createTeacherLeaveController,
};

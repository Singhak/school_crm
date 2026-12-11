const { Student } = require('../student/student-model');
const { Attendance } = require('./attendance-model');
const { Leave, LEAVE_STATUSES } = require('./leave-model');
const {
  enumerateDateRange,
  validateApplyLeave,
  validateRejectLeave,
} = require('./leave-validator');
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

function createLeaveController({
  LeaveModel = Leave,
  AttendanceModel = Attendance,
  StudentModel = Student,
} = {}) {
  async function applyLeave(req, res) {
    try {
      const validation = validateApplyLeave(req.body);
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

      const { studentId, fromDate, toDate, reason, appliedBy } = validation.sanitized;

      const student = await StudentModel.findById(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
          error: { code: 'STUDENT_NOT_FOUND', message: 'Student not found.' },
        });
      }

      const overlapping = await LeaveModel.findOne({
        studentId,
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

      const created = await LeaveModel.create({
        studentId,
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

  async function getLeaves(req, res) {
    try {
      const studentId = String(req.query.studentId || '').trim();
      const status = String(req.query.status || '').trim();

      const filter = {};
      if (studentId) {
        filter.studentId = studentId;
      }
      if (status && LEAVE_STATUSES.includes(status)) {
        filter.status = status;
      }

      const leaves = await LeaveModel.find(filter)
        .populate('studentId', 'student_name admission_no class_name section roll_no parent_name mobile')
        .sort({ created_at: -1 });

      const allLeaves = Object.keys(filter).length === 0
        ? leaves
        : await LeaveModel.find(studentId ? { studentId } : {});
      const stats = buildLeaveStats(allLeaves);
      const { data, pagination } = paginateArray(leaves, req.query);

      return res.status(200).json({
        success: true,
        data,
        stats,
        pagination,
        message: 'Leave list',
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

  async function approveLeave(req, res) {
    try {
      const leave = await LeaveModel.findById(req.params.id);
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

      const student = await StudentModel.findById(leave.studentId);
      const className = (student && student.class_name) || 'General';
      const leaveDates = enumerateDateRange(leave.fromDate, leave.toDate);

      for (const targetDate of leaveDates) {
        const existing = await AttendanceModel.findOne({
          studentId: leave.studentId,
          date: targetDate,
        });

        if (existing) {
          existing.status = 'Leave';
          existing.markedBy = actor;
          existing.markedAt = new Date();
          await existing.save();
        } else {
          await AttendanceModel.create({
            studentId: leave.studentId,
            className,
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

  async function rejectLeave(req, res) {
    try {
      const validation = validateRejectLeave(req.body);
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

      const leave = await LeaveModel.findById(req.params.id);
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
    applyLeave,
    getLeaves,
    approveLeave,
    rejectLeave,
  };
}

module.exports = {
  createLeaveController,
};

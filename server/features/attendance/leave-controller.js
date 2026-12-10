const { Student } = require('../student/student-model');
const { Attendance } = require('./attendance-model');
const { Leave, LEAVE_STATUSES } = require('./leave-model');
const {
  enumerateDateRange,
  validateApplyLeave,
  validateRejectLeave,
} = require('./leave-validator');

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
          message: 'Student nahi mila',
          error: { code: 'STUDENT_NOT_FOUND', message: 'Student nahi mila' },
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
          message: 'Is date par Leave pehle se hai',
          error: {
            code: 'OVERLAPPING_LEAVE',
            message: 'Is date par Leave pehle se hai',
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
        message: 'Leave apply ho gayi',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Leave apply karne me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Leave apply karne me error aaya',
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

      return res.status(200).json({
        success: true,
        data: leaves,
        stats,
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
          message: 'Leave record nahi mila',
          error: { code: 'LEAVE_NOT_FOUND', message: 'Leave record nahi mila' },
        });
      }

      if (leave.status === 'Rejected') {
        return res.status(400).json({
          success: false,
          message: 'Rejected leave approve nahi ho sakti',
          error: {
            code: 'INVALID_STATUS_TRANSITION',
            message: 'Rejected leave approve nahi ho sakti',
          },
        });
      }

      if (leave.status === 'Approved') {
        return res.status(400).json({
          success: false,
          message: 'Leave pehle se Approved hai',
          error: {
            code: 'ALREADY_APPROVED',
            message: 'Leave pehle se Approved hai',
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
        message: 'Leave approve ho gayi aur Attendance Leave mark ho gayi',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Leave approve karne me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Leave approve karne me error aaya',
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
          message: 'Leave record nahi mila',
          error: { code: 'LEAVE_NOT_FOUND', message: 'Leave record nahi mila' },
        });
      }

      if (leave.status === 'Approved') {
        return res.status(400).json({
          success: false,
          message: 'Approved leave reject nahi ho sakti',
          error: {
            code: 'INVALID_STATUS_TRANSITION',
            message: 'Approved leave reject nahi ho sakti',
          },
        });
      }

      if (leave.status === 'Rejected') {
        return res.status(400).json({
          success: false,
          message: 'Leave pehle se Rejected hai',
          error: {
            code: 'ALREADY_REJECTED',
            message: 'Leave pehle se Rejected hai',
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
        message: 'Leave reject ho gayi',
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Leave reject karne me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Leave reject karne me error aaya',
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

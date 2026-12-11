const { FeeReminder } = require('./fee-reminder-model');
const { FeePayment } = require('./fee-payment-model');
const { FeeStructure } = require('./fee-structure-model');
const { Student } = require('../student/student-model');
const {
  MAX_BULK_REMINDERS,
  validateDueQuery,
  validateSingleReminderInput,
  validateBulkReminderInput,
} = require('./fee-reminder-validator');
const { paginateArray } = require('../../utils/pagination');

function getTodayRange(now = new Date()) {
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  return { startOfDay, endOfDay };
}

function buildDefaultReminderMessage(student, dueAmount) {
  const parentOrStudent = student.parent_name || student.student_name;
  const schoolName = process.env.SCHOOL_NAME || 'School CRM Academy';
  return `Hello ${parentOrStudent},\n${student.student_name} (Class ${student.class_name}) has a pending fee of Rs. ${dueAmount}.\nPlease pay the fee at your earliest convenience.\n- ${schoolName}`;
}

function pickFeeStructureForClass(structures, className) {
  const matching = (structures || []).filter((fs) => fs.className === className);
  if (matching.length === 0) return null;

  const sorted = [...matching].sort((a, b) => {
    const aTime = new Date(a.created_at || a.createdAt || 0).getTime();
    const bTime = new Date(b.created_at || b.createdAt || 0).getTime();
    return bTime - aTime;
  });

  const active = sorted.find((fs) => fs.isActive !== false);
  return active || sorted[0];
}

function roundCurrency(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function createFeeReminderController({
  FeeReminderModel = FeeReminder,
  FeePaymentModel = FeePayment,
  FeeStructureModel = FeeStructure,
  StudentModel = Student,
} = {}) {
  async function computeDueStudents({ className = '', search = '', minDue = null, studentIds = null } = {}) {
    const studentFilter = { status: 'active' };
    if (className) {
      studentFilter.class_name = className;
    }
    if (Array.isArray(studentIds) && studentIds.length > 0) {
      studentFilter._id = { $in: studentIds };
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      studentFilter.$or = [{ student_name: regex }, { admission_no: regex }];
    }

    const students = await StudentModel.find(studentFilter);
    if (!Array.isArray(students) || students.length === 0) {
      return [];
    }

    const ids = students.map((s) => s._id);
    const [structures, payments, reminders] = await Promise.all([
      FeeStructureModel.find({}),
      FeePaymentModel.find({ studentId: { $in: ids } }),
      FeeReminderModel.find({ studentId: { $in: ids }, status: 'Sent' }).sort({ sentAt: -1 }),
    ]);

    const paidByStudent = new Map();
    for (const payment of payments || []) {
      const key = String(payment.studentId);
      paidByStudent.set(key, roundCurrency((paidByStudent.get(key) || 0) + (Number(payment.amountPaid) || 0)));
    }

    const { startOfDay, endOfDay } = getTodayRange();
    const lastReminderByStudent = new Map();
    const remindedTodaySet = new Set();

    for (const rem of reminders || []) {
      const key = String(rem.studentId);
      const sentTime = new Date(rem.sentAt || rem.created_at || 0).getTime();
      const existing = lastReminderByStudent.get(key);
      if (!existing || sentTime > existing.time) {
        lastReminderByStudent.set(key, { time: sentTime, sentAt: rem.sentAt || rem.created_at });
      }
      if (sentTime >= startOfDay.getTime() && sentTime <= endOfDay.getTime()) {
        remindedTodaySet.add(key);
      }
    }

    const dueList = [];
    for (const student of students) {
      const key = String(student._id);
      const feeStructure = pickFeeStructureForClass(structures, student.class_name);
      const totalFee = feeStructure ? roundCurrency(feeStructure.totalAmount) : 0;
      const paidAmount = paidByStudent.get(key) || 0;
      const dueAmount = Math.max(0, roundCurrency(totalFee - paidAmount));

      if (dueAmount <= 0) continue;
      if (minDue !== null && dueAmount < minDue) continue;

      const lastRem = lastReminderByStudent.get(key);
      dueList.push({
        _id: student._id,
        studentId: student._id,
        student_name: student.student_name,
        admission_no: student.admission_no,
        class_name: student.class_name,
        section: student.section,
        parent_name: student.parent_name,
        mobile: student.mobile,
        feeStructureId: feeStructure ? feeStructure._id : null,
        totalFee,
        paidAmount,
        dueAmount,
        lastReminderDate: lastRem ? lastRem.sentAt : null,
        remindedToday: remindedTodaySet.has(key),
      });
    }

    dueList.sort((a, b) => b.dueAmount - a.dueAmount);
    return dueList;
  }

  async function getDueList(req, res) {
    try {
      const validation = validateDueQuery(req.query);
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

      const dueList = await computeDueStudents(validation.sanitized);

      // Compute summary stats for V2 Premium stats cards
      const [allActiveStudents, allStructures, allPayments, todayReminders] = await Promise.all([
        StudentModel.find({ status: 'active' }),
        FeeStructureModel.find({}),
        FeePaymentModel.find({}),
        (() => {
          const { startOfDay, endOfDay } = getTodayRange();
          return FeeReminderModel.find({
            status: 'Sent',
            sentAt: { $gte: startOfDay, $lte: endOfDay },
          });
        })(),
      ]);

      const paidByStudentAll = new Map();
      for (const p of allPayments || []) {
        const k = String(p.studentId);
        paidByStudentAll.set(k, roundCurrency((paidByStudentAll.get(k) || 0) + (Number(p.amountPaid) || 0)));
      }

      let totalDueAll = 0;
      let dueStudentsCount = 0;
      let paidStudentsCount = 0;
      for (const st of allActiveStudents || []) {
        const fs = pickFeeStructureForClass(allStructures, st.class_name);
        const totalFee = fs ? roundCurrency(fs.totalAmount) : 0;
        const paid = paidByStudentAll.get(String(st._id)) || 0;
        const due = Math.max(0, roundCurrency(totalFee - paid));
        totalDueAll = roundCurrency(totalDueAll + due);
        if (due > 0) {
          dueStudentsCount += 1;
        } else if (totalFee > 0 || paid > 0) {
          paidStudentsCount += 1;
        }
      }

      const { data: pagedDueList, pagination } = paginateArray(dueList, req.query);

      return res.status(200).json({
        success: true,
        data: pagedDueList,
        pagination,
        stats: {
          totalDue: totalDueAll,
          dueStudents: dueStudentsCount,
          paidStudents: paidStudentsCount,
          reminderSentToday: (todayReminders || []).length,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Due list lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Due list lane me error aaya',
        },
      });
    }
  }

  async function sendReminderToStudent(req, res) {
    try {
      const validation = validateSingleReminderInput(req.params.studentId, req.body);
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

      const { studentId, message: customMessage, channel } = validation.sanitized;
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

      const structures = await FeeStructureModel.find({ className: student.class_name });
      const feeStructure = pickFeeStructureForClass(structures, student.class_name);
      const totalFee = feeStructure ? roundCurrency(feeStructure.totalAmount) : 0;

      const payments = await FeePaymentModel.find({ studentId: student._id });
      const paidAmount = roundCurrency(
        (payments || []).reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0)
      );
      const dueAmount = Math.max(0, roundCurrency(totalFee - paidAmount));

      if (dueAmount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Due amount is 0; no reminder sent.',
          error: {
            code: 'NO_DUE',
            message: 'Due amount is 0; no reminder sent.',
          },
        });
      }

      const cleanMobile = String(student.mobile || '').trim();
      if (!/^\d{10}$/.test(cleanMobile)) {
        const failedMessage = customMessage || buildDefaultReminderMessage(student, dueAmount);
        const sentBy =
          (req.user && (req.user.name || req.user.email || req.user.role)) || 'system';
        await FeeReminderModel.create({
          studentId: student._id,
          feeStructureId: feeStructure ? feeStructure._id : null,
          dueAmount,
          message: failedMessage,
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

      const { startOfDay, endOfDay } = getTodayRange();
      const existingToday = await FeeReminderModel.findOne({
        studentId: student._id,
        status: 'Sent',
        sentAt: { $gte: startOfDay, $lte: endOfDay },
      });

      if (existingToday) {
        return res.status(400).json({
          success: false,
          message: 'Reminder has already been sent today.',
          error: {
            code: 'DUPLICATE_REMINDER_TODAY',
            message: 'Reminder has already been sent today.',
          },
        });
      }

      const finalMessage = customMessage || buildDefaultReminderMessage(student, dueAmount);
      const sentBy =
        (req.user && (req.user.name || req.user.email || req.user.role)) || 'system';
      const sentAt = new Date();

      // MVP: Log WhatsApp reminder instead of calling external WhatsApp API
      console.log(
        `[WhatsApp Reminder] To: ${student.mobile} | Student: ${student.student_name} (${student.admission_no}) | Due: ${dueAmount} | Message: ${finalMessage}`
      );

      const reminder = await FeeReminderModel.create({
        studentId: student._id,
        feeStructureId: feeStructure ? feeStructure._id : null,
        dueAmount,
        message: finalMessage,
        channel,
        status: 'Sent',
        sentAt,
        sentBy: String(sentBy),
      });

      return res.status(201).json({
        success: true,
        message: 'Reminder sent successfully.',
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
        message: err.message || 'Unable to send reminder.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to send reminder.',
        },
      });
    }
  }

  async function sendBulkReminders(req, res) {
    try {
      const validation = validateBulkReminderInput(req.body);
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

      const { className, minDue, studentIds, message: customMessage, channel } = validation.sanitized;
      const dueStudents = await computeDueStudents({ className, minDue, studentIds });

      const eligible = [];
      const skipped = [];

      for (const item of dueStudents) {
        if (item.remindedToday) {
          skipped.push({
            studentId: item.studentId,
            student_name: item.student_name,
            reason: 'Reminder has already been sent today.',
          });
          continue;
        }
        if (eligible.length < MAX_BULK_REMINDERS) {
          eligible.push(item);
        } else {
          skipped.push({
            studentId: item.studentId,
            student_name: item.student_name,
            reason: `Max ${MAX_BULK_REMINDERS} limit`,
          });
        }
      }

      const sentBy =
        (req.user && (req.user.name || req.user.email || req.user.role)) || 'system';
      const reminders = [];

      for (const item of eligible) {
        const finalMessage = customMessage || buildDefaultReminderMessage(item, item.dueAmount);
        const sentAt = new Date();

        console.log(
          `[WhatsApp Bulk Reminder] To: ${item.mobile} | Student: ${item.student_name} (${item.admission_no}) | Due: ${item.dueAmount} | Message: ${finalMessage}`
        );

        const created = await FeeReminderModel.create({
          studentId: item.studentId,
          feeStructureId: item.feeStructureId || null,
          dueAmount: item.dueAmount,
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
        message: `Reminder sent to ${reminders.length} student(s).`,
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
        message: err.message || 'Unable to send bulk reminders.',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to send bulk reminders.',
        },
      });
    }
  }

  async function getReminderHistory(req, res) {
    try {
      const studentId = req.query.studentId ? String(req.query.studentId).trim() : '';
      const filter = {};
      if (studentId) {
        filter.studentId = studentId;
      }

      const history = await FeeReminderModel.find(filter)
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
        message: err.message || 'Reminder history lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Reminder history lane me error aaya',
        },
      });
    }
  }

  return {
    getDueList,
    sendReminderToStudent,
    sendBulkReminders,
    getReminderHistory,
  };
}

module.exports = {
  createFeeReminderController,
  getTodayRange,
  buildDefaultReminderMessage,
};

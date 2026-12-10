const { FeePayment, PAYMENT_MODES } = require('./fee-payment-model');
const { FeeStructure } = require('./fee-structure-model');
const { Student } = require('../student/student-model');

function roundCurrency(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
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

function parseDateRange(fromRaw, toRaw) {
  let fromDate = null;
  let toDate = null;

  if (fromRaw !== undefined && fromRaw !== null && String(fromRaw).trim() !== '') {
    const d = new Date(String(fromRaw).trim());
    if (Number.isNaN(d.getTime())) {
      return { error: 'From date sahi nahi hai' };
    }
    d.setHours(0, 0, 0, 0);
    fromDate = d;
  }

  if (toRaw !== undefined && toRaw !== null && String(toRaw).trim() !== '') {
    const d = new Date(String(toRaw).trim());
    if (Number.isNaN(d.getTime())) {
      return { error: 'To date sahi nahi hai' };
    }
    d.setHours(23, 59, 59, 999);
    toDate = d;
  }

  if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
    return { error: 'From date, To date se badi nahi ho sakti' };
  }

  return { fromDate, toDate, error: null };
}

function buildPaymentDateFilter(fromDate, toDate) {
  if (!fromDate && !toDate) return {};
  const range = {};
  if (fromDate) range.$gte = fromDate;
  if (toDate) range.$lte = toDate;
  return { paymentDate: range };
}

function formatDateYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createFeeReportController({
  FeePaymentModel = FeePayment,
  FeeStructureModel = FeeStructure,
  StudentModel = Student,
} = {}) {
  async function getSummary(req, res) {
    try {
      const { fromDate, toDate, error } = parseDateRange(req.query.from, req.query.to);
      if (error) {
        return res.status(400).json({
          success: false,
          message: error,
          error: { code: 'VALIDATION_ERROR', message: error },
        });
      }

      const paymentFilter = buildPaymentDateFilter(fromDate, toDate);
      const [students, structures, allPayments, filteredPayments] = await Promise.all([
        StudentModel.find({ status: 'active' }),
        FeeStructureModel.find({}),
        FeePaymentModel.find({}),
        fromDate || toDate ? FeePaymentModel.find(paymentFilter) : Promise.resolve(null),
      ]);

      const paymentsForCollection = filteredPayments !== null ? filteredPayments : allPayments;
      const totalCollection = roundCurrency(
        (paymentsForCollection || []).reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0)
      );

      const paidByStudent = new Map();
      for (const payment of allPayments || []) {
        const key = String(payment.studentId);
        paidByStudent.set(
          key,
          roundCurrency((paidByStudent.get(key) || 0) + (Number(payment.amountPaid) || 0))
        );
      }

      let totalDue = 0;
      let paidCount = 0;
      let dueCount = 0;

      for (const student of students || []) {
        const key = String(student._id);
        const fs = pickFeeStructureForClass(structures, student.class_name);
        const totalFee = fs ? roundCurrency(fs.totalAmount) : 0;
        const paidAmount = paidByStudent.get(key) || 0;
        const dueAmount = Math.max(0, roundCurrency(totalFee - paidAmount));

        totalDue = roundCurrency(totalDue + dueAmount);
        if (dueAmount > 0) {
          dueCount += 1;
        } else if (totalFee > 0 || paidAmount > 0) {
          paidCount += 1;
        }
      }

      return res.status(200).json({
        success: true,
        data: {
          totalCollection,
          totalDue,
          totalStudents: (students || []).length,
          paidCount,
          dueCount,
          paymentCount: (paymentsForCollection || []).length,
          from: req.query.from ? String(req.query.from).trim() : null,
          to: req.query.to ? String(req.query.to).trim() : null,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Summary report lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Summary report lane me error aaya',
        },
      });
    }
  }

  async function getDailyReport(req, res) {
    try {
      const rawDate = req.query.date ? String(req.query.date).trim() : '';
      const targetDate = rawDate ? new Date(rawDate) : new Date();
      if (Number.isNaN(targetDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Date sahi nahi hai',
          error: { code: 'VALIDATION_ERROR', message: 'Date sahi nahi hai' },
        });
      }

      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      const payments = await FeePaymentModel.find({
        paymentDate: { $gte: startOfDay, $lte: endOfDay },
      })
        .populate('studentId', 'student_name admission_no class_name section mobile')
        .sort({ paymentDate: -1, created_at: -1 });

      const items = (payments || []).map((p) => {
        const studentObj =
          p.studentId && typeof p.studentId === 'object' && p.studentId.student_name
            ? p.studentId
            : null;
        return {
          _id: p._id,
          receiptNo: p.receiptNo,
          amountPaid: roundCurrency(p.amountPaid),
          paymentMode: p.paymentMode,
          paymentDate: p.paymentDate,
          remark: p.remark || '',
          collectedBy: p.collectedBy || '',
          studentId: studentObj ? studentObj._id : p.studentId,
          student_name: studentObj ? studentObj.student_name : '',
          admission_no: studentObj ? studentObj.admission_no : '',
          class_name: studentObj ? studentObj.class_name : '',
          section: studentObj ? studentObj.section : '',
        };
      });

      const totalCollection = roundCurrency(
        items.reduce((sum, item) => sum + (Number(item.amountPaid) || 0), 0)
      );

      return res.status(200).json({
        success: true,
        data: {
          date: rawDate || formatDateYMD(targetDate),
          totalCollection,
          count: items.length,
          payments: items,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Daily collection report lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Daily collection report lane me error aaya',
        },
      });
    }
  }

  async function getClassWiseReport(req, res) {
    try {
      const { fromDate, toDate, error } = parseDateRange(req.query.from, req.query.to);
      if (error) {
        return res.status(400).json({
          success: false,
          message: error,
          error: { code: 'VALIDATION_ERROR', message: error },
        });
      }

      const paymentFilter = buildPaymentDateFilter(fromDate, toDate);
      const [allStudents, structures, allPayments, filteredPayments] = await Promise.all([
        StudentModel.find({}),
        FeeStructureModel.find({}),
        FeePaymentModel.find({}),
        fromDate || toDate ? FeePaymentModel.find(paymentFilter) : Promise.resolve(null),
      ]);

      const studentById = new Map();
      const activeStudents = [];
      for (const s of allStudents || []) {
        studentById.set(String(s._id), s);
        if (s.status === 'active') {
          activeStudents.push(s);
        }
      }

      const paidAllTimeByStudent = new Map();
      for (const p of allPayments || []) {
        const key = String(p.studentId);
        paidAllTimeByStudent.set(
          key,
          roundCurrency((paidAllTimeByStudent.get(key) || 0) + (Number(p.amountPaid) || 0))
        );
      }

      const classMap = new Map();
      function ensureClass(className) {
        const label = className || 'Unassigned';
        if (!classMap.has(label)) {
          classMap.set(label, {
            className: label,
            studentCount: 0,
            totalCollection: 0,
            totalDue: 0,
            paymentCount: 0,
          });
        }
        return classMap.get(label);
      }

      for (const student of activeStudents) {
        const entry = ensureClass(student.class_name);
        entry.studentCount += 1;
        const fs = pickFeeStructureForClass(structures, student.class_name);
        const totalFee = fs ? roundCurrency(fs.totalAmount) : 0;
        const paidAmount = paidAllTimeByStudent.get(String(student._id)) || 0;
        const dueAmount = Math.max(0, roundCurrency(totalFee - paidAmount));
        entry.totalDue = roundCurrency(entry.totalDue + dueAmount);
      }

      const paymentsForCollection = filteredPayments !== null ? filteredPayments : allPayments;
      for (const payment of paymentsForCollection || []) {
        const student = studentById.get(String(payment.studentId));
        const entry = ensureClass(student ? student.class_name : 'Unassigned');
        entry.totalCollection = roundCurrency(
          entry.totalCollection + (Number(payment.amountPaid) || 0)
        );
        entry.paymentCount += 1;
      }

      const classes = Array.from(classMap.values()).sort((a, b) =>
        a.className.localeCompare(b.className, undefined, { numeric: true })
      );

      const totalCollection = roundCurrency(
        classes.reduce((sum, item) => sum + item.totalCollection, 0)
      );
      const totalDue = roundCurrency(classes.reduce((sum, item) => sum + item.totalDue, 0));

      return res.status(200).json({
        success: true,
        data: {
          totalCollection,
          totalDue,
          classes,
        },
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

  async function getModeWiseReport(req, res) {
    try {
      const { fromDate, toDate, error } = parseDateRange(req.query.from, req.query.to);
      if (error) {
        return res.status(400).json({
          success: false,
          message: error,
          error: { code: 'VALIDATION_ERROR', message: error },
        });
      }

      const paymentFilter = buildPaymentDateFilter(fromDate, toDate);
      const payments = await FeePaymentModel.find(paymentFilter);

      const modeMap = new Map();
      for (const mode of PAYMENT_MODES) {
        modeMap.set(mode, { paymentMode: mode, totalAmount: 0, count: 0 });
      }

      for (const payment of payments || []) {
        const mode = payment.paymentMode || 'Cash';
        if (!modeMap.has(mode)) {
          modeMap.set(mode, { paymentMode: mode, totalAmount: 0, count: 0 });
        }
        const entry = modeMap.get(mode);
        entry.totalAmount = roundCurrency(entry.totalAmount + (Number(payment.amountPaid) || 0));
        entry.count += 1;
      }

      const modes = Array.from(modeMap.values());
      const totalCollection = roundCurrency(
        modes.reduce((sum, item) => sum + item.totalAmount, 0)
      );

      return res.status(200).json({
        success: true,
        data: {
          totalCollection,
          modes,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Mode-wise report lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Mode-wise report lane me error aaya',
        },
      });
    }
  }

  return {
    getSummary,
    getDailyReport,
    getClassWiseReport,
    getModeWiseReport,
  };
}

module.exports = {
  createFeeReportController,
  parseDateRange,
};

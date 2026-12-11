const { FeePayment } = require('./fee-payment-model');
const { FeeStructure } = require('./fee-structure-model');
const { Student } = require('../student/student-model');
const { validateFeeCollectInput, validateCorrectionInput } = require('./fee-payment-validator');
const { paginateArray } = require('../../utils/pagination');

async function generateCorrectionReceiptNo(FeePaymentModel, paymentDate) {
  const year = new Date(paymentDate || Date.now()).getFullYear();
  const prefix = `COR-${year}-`;
  const regex = new RegExp(`^${prefix}(\\d+)$`);

  const existing = await FeePaymentModel.find({
    receiptNo: new RegExp(`^${prefix}`),
  }).sort({ receiptNo: -1 });

  let maxSeq = 0;
  for (const doc of existing) {
    const match = regex.exec(String(doc.receiptNo || ''));
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (seq > maxSeq) maxSeq = seq;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

async function generateReceiptNo(FeePaymentModel, paymentDate) {
  const year = new Date(paymentDate || Date.now()).getFullYear();
  const prefix = `REC-${year}-`;
  const regex = new RegExp(`^${prefix}(\\d+)$`);

  const existing = await FeePaymentModel.find({
    receiptNo: new RegExp(`^${prefix}`),
  }).sort({ receiptNo: -1 });

  let maxSeq = 0;
  for (const doc of existing) {
    const match = regex.exec(String(doc.receiptNo || ''));
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (seq > maxSeq) maxSeq = seq;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

function buildReceiptData({ payment, student, feeStructure, totalFee, paidAmount, dueAmount }) {
  return {
    _id: payment._id,
    schoolName: process.env.SCHOOL_NAME || 'School CRM Academy',
    receiptNo: payment.receiptNo,
    type: payment.type || 'payment',
    linkedReceiptNo: payment.linkedReceiptNo || '',
    reason: payment.reason || '',
    correctedBy: payment.correctedBy || '',
    correctedAt: payment.correctedAt || null,
    paymentDate: payment.paymentDate,
    amountPaid: payment.amountPaid,
    paymentMode: payment.paymentMode,
    remark: payment.remark || '',
    collectedBy: payment.collectedBy || '',
    studentId: payment.studentId,
    feeStructureId: payment.feeStructureId || (feeStructure ? feeStructure._id : null),
    student: student
      ? {
          _id: student._id,
          student_name: student.student_name,
          admission_no: student.admission_no,
          class_name: student.class_name,
          section: student.section,
          parent_name: student.parent_name,
          mobile: student.mobile,
        }
      : null,
    totalFee: totalFee !== undefined ? totalFee : null,
    paidAmount: paidAmount !== undefined ? paidAmount : null,
    dueAmount: dueAmount !== undefined ? dueAmount : null,
  };
}

function createFeePaymentController({
  FeePaymentModel = FeePayment,
  FeeStructureModel = FeeStructure,
  StudentModel = Student,
} = {}) {
  async function getStudentFeeSummary(studentId) {
    const student = await StudentModel.findById(studentId);
    if (!student) return null;

    let feeStructure = null;
    const activeStructures = await FeeStructureModel.find({
      className: student.class_name,
      isActive: true,
    }).sort({ created_at: -1 });

    if (Array.isArray(activeStructures) && activeStructures.length > 0) {
      feeStructure = activeStructures[0];
    } else {
      const anyStructures = await FeeStructureModel.find({
        className: student.class_name,
      }).sort({ created_at: -1 });
      if (Array.isArray(anyStructures) && anyStructures.length > 0) {
        feeStructure = anyStructures[0];
      }
    }

    const totalFee = feeStructure ? Math.round((Number(feeStructure.totalAmount) || 0) * 100) / 100 : 0;
    const payments = await FeePaymentModel.find({ studentId: student._id }).sort({
      paymentDate: -1,
      created_at: -1,
    });

    const paidAmount =
      Math.round(payments.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0) * 100) / 100;
    const dueAmount = Math.max(0, Math.round((totalFee - paidAmount) * 100) / 100);

    return {
      student,
      feeStructure,
      totalFee,
      paidAmount,
      dueAmount,
      payments,
    };
  }

  async function getStudentFees(req, res) {
    try {
      const { id } = req.params;
      const summary = await getStudentFeeSummary(id);

      if (!summary) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          student: {
            _id: summary.student._id,
            student_name: summary.student.student_name,
            admission_no: summary.student.admission_no,
            class_name: summary.student.class_name,
            section: summary.student.section,
            parent_name: summary.student.parent_name,
            mobile: summary.student.mobile,
          },
          feeStructure: summary.feeStructure,
          totalFee: summary.totalFee,
          paidAmount: summary.paidAmount,
          dueAmount: summary.dueAmount,
          payments: summary.payments,
        },
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Student fee detail lane me error aaya',
        },
      });
    }
  }

  async function collectFee(req, res) {
    try {
      const baseValidation = validateFeeCollectInput(req.body);
      if (!baseValidation.valid) {
        return res.status(400).json({
          success: false,
          message: baseValidation.errors[0],
          error: {
            code: 'VALIDATION_ERROR',
            message: baseValidation.errors[0],
            details: baseValidation.errors,
          },
        });
      }

      const summary = await getStudentFeeSummary(baseValidation.sanitized.studentId);
      if (!summary) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }

      const dueValidation = validateFeeCollectInput(req.body, { dueAmount: summary.dueAmount });
      if (!dueValidation.valid) {
        return res.status(400).json({
          success: false,
          message: dueValidation.errors[0],
          error: {
            code: 'AMOUNT_EXCEEDS_DUE',
            message: dueValidation.errors[0],
            details: dueValidation.errors,
          },
        });
      }

      const { amountPaid, paymentMode, paymentDate, remark } = dueValidation.sanitized;
      const collectedBy =
        (req.user && (req.user.name || req.user.email || req.user.id)) || 'Accountant';

      let created = null;
      let attempts = 0;
      while (!created && attempts < 3) {
        attempts += 1;
        const receiptNo = await generateReceiptNo(FeePaymentModel, paymentDate);
        try {
          created = await FeePaymentModel.create({
            studentId: summary.student._id,
            feeStructureId: summary.feeStructure ? summary.feeStructure._id : null,
            amountPaid,
            paymentMode,
            receiptNo,
            paymentDate,
            remark,
            collectedBy: String(collectedBy),
          });
        } catch (createErr) {
          if (createErr && createErr.code === 11000 && attempts < 3) {
            continue;
          }
          throw createErr;
        }
      }

      const updatedPaid = Math.round((summary.paidAmount + amountPaid) * 100) / 100;
      const updatedDue = Math.max(0, Math.round((summary.totalFee - updatedPaid) * 100) / 100);

      const receipt = buildReceiptData({
        payment: created,
        student: summary.student,
        feeStructure: summary.feeStructure,
        totalFee: summary.totalFee,
        paidAmount: updatedPaid,
        dueAmount: updatedDue,
      });

      return res.status(201).json({
        success: true,
        message: 'Fee payment recorded successfully.',
        data: {
          payment: created,
          receipt,
          totalFee: summary.totalFee,
          paidAmount: updatedPaid,
          dueAmount: updatedDue,
        },
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Unable to collect fee.',
        },
      });
    }
  }

  async function getReceiptById(req, res) {
    try {
      const { id } = req.params;
      let payment = null;

      try {
        payment = await FeePaymentModel.findById(id);
      } catch (castErr) {
        if (!castErr || castErr.name !== 'CastError') {
          throw castErr;
        }
      }

      if (!payment) {
        payment = await FeePaymentModel.findOne({ receiptNo: id });
      }

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Receipt not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Receipt not found.',
          },
        });
      }

      const summary = await getStudentFeeSummary(payment.studentId);
      const receipt = buildReceiptData({
        payment,
        student: summary ? summary.student : null,
        feeStructure: summary ? summary.feeStructure : null,
        totalFee: summary ? summary.totalFee : undefined,
        paidAmount: summary ? summary.paidAmount : undefined,
        dueAmount: summary ? summary.dueAmount : undefined,
      });

      return res.status(200).json({
        success: true,
        data: receipt,
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Receipt lane me error aaya',
        },
      });
    }
  }

  async function listPayments(req, res) {
    try {
      const filter = {};
      const studentId = String(req.query.studentId || '').trim();
      if (studentId) {
        filter.studentId = studentId;
      }

      const payments = await FeePaymentModel.find(filter).sort({
        paymentDate: -1,
        created_at: -1,
      });
      const { data, pagination } = paginateArray(payments, req.query);

      return res.status(200).json({
        success: true,
        data,
        pagination,
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(200).json({
          success: true,
          data: [],
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Payment history lane me error aaya',
        },
      });
    }
  }

  async function getStudentFeeLedger(req, res) {
    try {
      const { id } = req.params;
      const summary = await getStudentFeeSummary(id);

      if (!summary) {
        return res.status(404).json({
          success: false,
          message: 'Student not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Student not found.',
          },
        });
      }

      const chronological = [...summary.payments].sort((a, b) => {
        const da = new Date(a.paymentDate || a.created_at || 0).getTime();
        const db = new Date(b.paymentDate || b.created_at || 0).getTime();
        if (da !== db) return da - db;
        const ca = new Date(a.created_at || 0).getTime();
        const cb = new Date(b.created_at || 0).getTime();
        return ca - cb;
      });

      let runningPaid = 0;
      const entries = chronological.map((p) => {
        const amount = Number(p.amountPaid) || 0;
        runningPaid = Math.round((runningPaid + amount) * 100) / 100;
        const runningBalance = Math.max(
          0,
          Math.round((summary.totalFee - runningPaid) * 100) / 100
        );
        return {
          _id: p._id,
          studentId: p.studentId,
          feeStructureId: p.feeStructureId,
          type: p.type || 'payment',
          receiptNo: p.receiptNo,
          linkedReceiptNo: p.linkedReceiptNo || '',
          reason: p.reason || '',
          amountPaid: amount,
          paymentMode: p.paymentMode,
          paymentDate: p.paymentDate,
          remark: p.remark || '',
          collectedBy: p.collectedBy || '',
          correctedBy: p.correctedBy || '',
          correctedAt: p.correctedAt || null,
          created_at: p.created_at,
          runningBalance,
        };
      });

      const totalPayments = entries.filter((e) => e.type !== 'correction').length;
      const totalCorrections = entries.filter((e) => e.type === 'correction').length;
      const { data: pagedEntries, pagination } = paginateArray(entries, req.query);

      return res.status(200).json({
        success: true,
        data: {
          student: {
            _id: summary.student._id,
            student_name: summary.student.student_name,
            admission_no: summary.student.admission_no,
            class_name: summary.student.class_name,
            section: summary.student.section,
            parent_name: summary.student.parent_name,
            mobile: summary.student.mobile,
          },
          totalFee: summary.totalFee,
          totalPaid: summary.paidAmount,
          dueAmount: summary.dueAmount,
          totalPayments,
          totalCorrections,
          entries: pagedEntries,
          pagination,
        },
        pagination,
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
        message: err.message || 'Fee ledger lane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Fee ledger lane me error aaya',
        },
      });
    }
  }

  async function createCorrection(req, res) {
    try {
      const validation = validateCorrectionInput(req.body);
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

      const { originalReceiptNo, correctionAmount, reason, remark } = validation.sanitized;

      const originalPayment = await FeePaymentModel.findOne({ receiptNo: originalReceiptNo });
      if (!originalPayment) {
        return res.status(404).json({
          success: false,
          message: 'Original receipt not found.',
          error: {
            code: 'NOT_FOUND',
            message: 'Original receipt not found.',
          },
        });
      }

      if (originalPayment.type === 'correction') {
        return res.status(400).json({
          success: false,
          message: 'Cannot apply a correction to an existing correction entry.',
          error: {
            code: 'INVALID_OPERATION',
            message: 'Cannot apply a correction to an existing correction entry.',
          },
        });
      }

      const existingCorrections = await FeePaymentModel.find({
        type: 'correction',
        linkedReceiptNo: originalPayment.receiptNo,
      });
      const alreadyReversed = existingCorrections.reduce(
        (sum, c) => sum + Math.abs(Number(c.amountPaid) || 0),
        0
      );
      if (alreadyReversed + Math.abs(correctionAmount) > Number(originalPayment.amountPaid)) {
        return res.status(400).json({
          success: false,
          message: 'Correction amount cannot exceed the original payment.',
          error: {
            code: 'AMOUNT_EXCEEDS_ORIGINAL',
            message: 'Correction amount cannot exceed the original payment.',
          },
        });
      }

      const correctedBy =
        (req.user && (req.user.name || req.user.email || req.user.id)) || 'Admin';
      const now = new Date();

      let created = null;
      let attempts = 0;
      while (!created && attempts < 3) {
        attempts += 1;
        const receiptNo = await generateCorrectionReceiptNo(FeePaymentModel, now);
        try {
          created = await FeePaymentModel.create({
            studentId: originalPayment.studentId,
            feeStructureId: originalPayment.feeStructureId || null,
            type: 'correction',
            amountPaid: correctionAmount,
            paymentMode: originalPayment.paymentMode,
            receiptNo,
            linkedReceiptNo: originalPayment.receiptNo,
            reason,
            paymentDate: now,
            remark,
            collectedBy: originalPayment.collectedBy || '',
            correctedBy: String(correctedBy),
            correctedAt: now,
          });
        } catch (createErr) {
          if (createErr && createErr.code === 11000 && attempts < 3) {
            continue;
          }
          throw createErr;
        }
      }

      const summary = await getStudentFeeSummary(originalPayment.studentId);

      return res.status(201).json({
        success: true,
        message: 'Correction entry saved successfully.',
        data: {
          correction: created,
          totalFee: summary ? summary.totalFee : 0,
          totalPaid: summary ? summary.paidAmount : 0,
          dueAmount: summary ? summary.dueAmount : 0,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Correction entry banane me error aaya',
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Correction entry banane me error aaya',
        },
      });
    }
  }

  async function getCorrectionHistory(req, res) {
    try {
      const filter = { type: 'correction' };
      const studentId = String(req.query.studentId || '').trim();
      if (studentId) {
        filter.studentId = studentId;
      }

      const corrections = await FeePaymentModel.find(filter).sort({
        correctedAt: -1,
        created_at: -1,
      });
      const { data, pagination } = paginateArray(corrections, req.query);

      return res.status(200).json({
        success: true,
        data,
        pagination,
      });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return res.status(200).json({
          success: true,
          data: [],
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

  function blockDeletePayment(req, res) {
    return res.status(405).json({
      success: false,
      message: 'Deletion is not allowed. Please create a correction entry instead.',
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Deletion is not allowed. Please create a correction entry instead.',
      },
    });
  }

  return {
    getStudentFees,
    getStudentFeeLedger,
    collectFee,
    getReceiptById,
    listPayments,
    createCorrection,
    getCorrectionHistory,
    blockDeletePayment,
  };
}

module.exports = {
  createFeePaymentController,
  generateReceiptNo,
};

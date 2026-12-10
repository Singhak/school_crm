const { FeePayment } = require('./fee-payment-model');
const { FeeStructure } = require('./fee-structure-model');
const { Student } = require('../student/student-model');
const { validateFeeCollectInput } = require('./fee-payment-validator');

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
          message: 'Student nahi mila',
          error: {
            code: 'NOT_FOUND',
            message: 'Student nahi mila',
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
            message: 'Student nahi mila',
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
          message: 'Student nahi mila',
          error: {
            code: 'NOT_FOUND',
            message: 'Student nahi mila',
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
        message: 'Fee collect ho gayi',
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
            message: 'Student nahi mila',
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: err.message || 'Fee collect karne me error aaya',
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
          message: 'Receipt nahi mili',
          error: {
            code: 'NOT_FOUND',
            message: 'Receipt nahi mili',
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

      return res.status(200).json({
        success: true,
        data: payments,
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

  return {
    getStudentFees,
    collectFee,
    getReceiptById,
    listPayments,
  };
}

module.exports = {
  createFeePaymentController,
  generateReceiptNo,
};

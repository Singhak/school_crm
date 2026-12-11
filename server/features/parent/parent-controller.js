const mongoose = require('mongoose');
const { Student } = require('../student/student-model');
const { Attendance } = require('../attendance/attendance-model');
const { FeePayment } = require('../fees/fee-payment-model');
const { FeeStructure } = require('../fees/fee-structure-model');
const { Homework } = require('../dashboard/homework-model');
const { Notice } = require('../dashboard/notice-model');
const { Marks } = require('../exams/marks-model');
const { Exam } = require('../exams/exam-model');

function isStudentOwnedByParent(student, user) {
  if (!student || !user) return false;
  const userId = String(user.id || user._id || '');
  if (student.parentId) {
    return Boolean(userId) && String(student.parentId) === userId;
  }
  const userMobile = String(user.mobile || '').trim();
  return Boolean(userMobile) && String(student.mobile || '').trim() === userMobile;
}

function buildParentStudentsQuery(user) {
  const userId = String((user && (user.id || user._id)) || '');
  const userMobile = String((user && user.mobile) || '').trim();
  const orConditions = [];
  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    orConditions.push({ parentId: new mongoose.Types.ObjectId(userId) });
  }
  if (userMobile) {
    orConditions.push({ parentId: null, mobile: userMobile });
  }
  if (orConditions.length === 0) {
    return { _id: null };
  }
  return { status: 'active', $or: orConditions };
}

function buildClassMatchRegex(student) {
  const cls = String((student && student.class_name) || '').trim();
  if (!cls) return null;
  const escaped = cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}(\\b|\\s|-|$)`, 'i');
}

function createParentController({
  StudentModel = Student,
  AttendanceModel = Attendance,
  FeePaymentModel = FeePayment,
  FeeStructureModel = FeeStructure,
  HomeworkModel = Homework,
  NoticeModel = Notice,
  MarksModel = Marks,
  ExamModel = Exam,
} = {}) {
  async function verifyChildAccess(req, res) {
    const { studentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You do not have access to this student.' },
      });
      return null;
    }

    const student = await StudentModel.findById(studentId).lean();
    if (!student) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Student not found.' },
      });
      return null;
    }

    if (!isStudentOwnedByParent(student, req.user)) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You do not have permission to view this student.' },
      });
      return null;
    }

    return student;
  }

  async function listChildren(req, res) {
    try {
      const query = buildParentStudentsQuery(req.user);
      const children = await StudentModel.find(query)
        .select('student_name class_name section roll_no admission_no parent_name mobile status')
        .sort({ student_name: 1 })
        .lean();
      return res.json({ success: true, data: children });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Unable to load children.' },
      });
    }
  }

  async function getChildAttendance(req, res) {
    try {
      const student = await verifyChildAccess(req, res);
      if (!student) return undefined;

      const records = await AttendanceModel.find({
        studentId: student._id,
        type: { $ne: 'correction' },
      })
        .sort({ date: -1 })
        .limit(30)
        .lean();

      const totalDays = records.length;
      const presentCount = records.filter((r) => String(r.status).toLowerCase() === 'present').length;
      const absentCount = records.filter((r) => String(r.status).toLowerCase() === 'absent').length;
      const attendancePercent = totalDays > 0 ? Math.round((presentCount / totalDays) * 100) : 0;

      return res.json({
        success: true,
        data: {
          student,
          totalDays,
          presentCount,
          absentCount,
          attendancePercent,
          records,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Unable to load attendance.' },
      });
    }
  }

  async function getChildFees(req, res) {
    try {
      const student = await verifyChildAccess(req, res);
      if (!student) return undefined;

      const feeStructure = await FeeStructureModel.findOne({
        className: student.class_name,
      })
        .sort({ updatedAt: -1 })
        .lean();

      const payments = await FeePaymentModel.find({ studentId: student._id })
        .sort({ paymentDate: -1 })
        .lean();

      const totalFee = feeStructure ? Number(feeStructure.totalAmount || 0) : 0;
      const paidAmount = payments.reduce((sum, p) => {
        if (p.type === 'correction') return sum;
        return sum + Number(p.amountPaid || 0);
      }, 0);
      const dueAmount = Math.max(totalFee - paidAmount, 0);

      return res.json({
        success: true,
        data: {
          student,
          totalFee,
          paidAmount,
          dueAmount,
          payments,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Unable to load fee details.' },
      });
    }
  }

  async function getChildHomework(req, res) {
    try {
      const student = await verifyChildAccess(req, res);
      if (!student) return undefined;

      const classRegex = buildClassMatchRegex(student);
      const query = { status: 'Active' };
      if (classRegex) {
        query.className = { $regex: classRegex };
      }

      const homework = await HomeworkModel.find(query)
        .sort({ dueDate: -1, createdAt: -1 })
        .limit(20)
        .lean();

      return res.json({ success: true, data: homework });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Unable to load homework.' },
      });
    }
  }

  async function getChildNotices(req, res) {
    try {
      const student = await verifyChildAccess(req, res);
      if (!student) return undefined;

      const classRegex = buildClassMatchRegex(student);
      const classFilters = [{ className: 'All' }, { className: '' }, { className: null }];
      if (classRegex) {
        classFilters.push({ className: { $regex: classRegex } });
      }

      const notices = await NoticeModel.find({
        status: 'Active',
        $or: classFilters,
      })
        .sort({ publishDate: -1, createdAt: -1 })
        .limit(20)
        .lean();

      return res.json({ success: true, data: notices });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Unable to load notices.' },
      });
    }
  }

  async function getChildResults(req, res) {
    try {
      const student = await verifyChildAccess(req, res);
      if (!student) return undefined;

      const marks = await MarksModel.find({ studentId: student._id })
        .sort({ createdAt: -1 })
        .lean();

      if (marks.length === 0) {
        return res.json({
          success: true,
          data: {
            student,
            exam: null,
            subjects: [],
            totalObtained: 0,
            totalMax: 0,
            percentage: 0,
          },
        });
      }

      const latestExamId = marks[0].examId;
      const exam = latestExamId ? await ExamModel.findById(latestExamId).lean() : null;
      const examMarks = marks.filter((m) => String(m.examId) === String(latestExamId));

      let totalObtained = 0;
      let totalMax = 0;
      for (const m of examMarks) {
        if (!m.isAbsent && Number.isFinite(m.marksObtained)) {
          totalObtained += Number(m.marksObtained);
        }
        if (Number.isFinite(m.totalMarks)) {
          totalMax += Number(m.totalMarks);
        }
      }
      const percentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;

      return res.json({
        success: true,
        data: {
          student,
          exam,
          subjects: examMarks,
          totalObtained,
          totalMax,
          percentage,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Unable to load exam results.' },
      });
    }
  }

  return {
    listChildren,
    getChildAttendance,
    getChildFees,
    getChildHomework,
    getChildNotices,
    getChildResults,
  };
}

module.exports = {
  createParentController,
  isStudentOwnedByParent,
};

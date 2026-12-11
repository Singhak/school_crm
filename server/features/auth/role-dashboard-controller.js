const { Student } = require('../student/student-model');
const { Teacher } = require('../teachers/teacher-model');
const { FeePayment } = require('../fees/fee-payment-model');
const { FeeStructure } = require('../fees/fee-structure-model');
const { Attendance } = require('../attendance/attendance-model');
const { TeacherAttendance } = require('../teachers/teacher-attendance-model');
const { Leave } = require('../attendance/leave-model');
const { TeacherLeave } = require('../teachers/teacher-leave-model');
const { Exam } = require('../exams/exam-model');
const { Homework } = require('../dashboard/homework-model');
const { Notice } = require('../dashboard/notice-model');
const { resolveEffectiveAttendance } = require('../attendance/attendance-utils');
const { resolveEffectiveTeacherAttendance } = require('../teachers/teacher-correction-controller');

function roundCurrency(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function pickFeeStructureForClass(structures, className) {
  const matching = (structures || []).filter((fs) => fs.className === className);
  if (matching.length === 0) return null;
  const sorted = [...matching].sort((a, b) => {
    const aTime = new Date(a.created_at || a.createdAt || 0).getTime();
    const bTime = new Date(b.created_at || b.createdAt || 0).getTime();
    return bTime - aTime;
  });
  return sorted.find((fs) => fs.isActive !== false) || sorted[0];
}

function createRoleDashboardController({
  StudentModel = Student,
  TeacherModel = Teacher,
  FeePaymentModel = FeePayment,
  FeeStructureModel = FeeStructure,
  AttendanceModel = Attendance,
  TeacherAttendanceModel = TeacherAttendance,
  LeaveModel = Leave,
  TeacherLeaveModel = TeacherLeave,
  ExamModel = Exam,
  HomeworkModel = Homework,
  NoticeModel = Notice,
} = {}) {
  async function getOwnerSummary(req, res) {
    try {
      const todayStart = startOfDay(new Date());
      const todayEnd = endOfDay(new Date());

      const [
        totalStudents,
        activeStudents,
        totalTeachers,
        feeStructures,
        allPayments,
        todayPayments,
        todayAttendanceDocs,
      ] = await Promise.all([
        StudentModel.countDocuments({ status: 'active' }),
        StudentModel.find({ status: 'active' }).select('_id student_name class_name section').lean(),
        TeacherModel.countDocuments({ status: 'Active' }),
        FeeStructureModel.find({}).lean(),
        FeePaymentModel.find({})
          .populate('studentId', 'student_name class_name section')
          .sort({ paymentDate: -1 })
          .lean(),
        FeePaymentModel.find({ paymentDate: { $gte: todayStart, $lte: todayEnd } })
          .populate('studentId', 'student_name class_name section')
          .sort({ paymentDate: -1 })
          .lean(),
        AttendanceModel.find({ date: { $gte: todayStart, $lte: todayEnd } }).lean(),
      ]);

      const totalFeesCollectedToday = roundCurrency(
        todayPayments.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0)
      );

      // Calculate total pending fees across active students
      const paidByStudent = new Map();
      for (const p of allPayments) {
        const sid = p.studentId ? String(p.studentId._id || p.studentId) : '';
        if (!sid) continue;
        paidByStudent.set(sid, (paidByStudent.get(sid) || 0) + (Number(p.amountPaid) || 0));
      }

      let pendingFees = 0;
      for (const s of activeStudents) {
        const structure = pickFeeStructureForClass(feeStructures, s.class_name);
        const totalFee = structure
          ? Number(structure.totalAmount || structure.totalFee || structure.amount || 0)
          : 0;
        const paid = paidByStudent.get(String(s._id)) || 0;
        if (totalFee > paid) {
          pendingFees += totalFee - paid;
        }
      }
      pendingFees = roundCurrency(pendingFees);

      const effectiveAttendance = resolveEffectiveAttendance(todayAttendanceDocs);
      const presentToday = effectiveAttendance.filter((a) => a.status === 'Present').length;

      const dailyCollection = (todayPayments.length > 0 ? todayPayments : allPayments.slice(0, 10)).map(
        (p) => ({
          id: String(p._id),
          receiptNo: p.receiptNo || '-',
          studentName: (p.studentId && (p.studentId.student_name || p.studentId.name)) || 'Student',
          className: (p.studentId && (p.studentId.class_name || p.studentId.className)) || '-',
          amountPaid: roundCurrency(p.amountPaid),
          paymentMode: p.paymentMode || 'Cash',
          collectedBy: p.collectedBy || 'Accountant',
          paymentDate: p.paymentDate,
          type: p.type || 'payment',
        })
      );

      return res.json({
        success: true,
        data: {
          stats: {
            totalFeesCollectedToday,
            pendingFees,
            totalStudents,
            totalTeachers,
            presentToday,
          },
          dailyCollection,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: 'Unable to load owner dashboard summary.',
        error: { code: 'SERVER_ERROR', message: 'Unable to load owner dashboard summary.' },
      });
    }
  }

  async function getPrincipalSummary(req, res) {
    try {
      const todayStart = startOfDay(new Date());
      const todayEnd = endOfDay(new Date());

      const [
        todayAttendanceDocs,
        todayTeacherAttendanceDocs,
        pendingStudentLeaves,
        pendingTeacherLeaves,
        upcomingExamsList,
        pendingHomeworkCount,
        recentNotices,
      ] = await Promise.all([
        AttendanceModel.find({ date: { $gte: todayStart, $lte: todayEnd } }).lean(),
        TeacherAttendanceModel.find({ date: { $gte: todayStart, $lte: todayEnd } }).lean(),
        LeaveModel.find({ status: 'Pending' })
          .populate('studentId', 'student_name class_name section')
          .sort({ created_at: -1 })
          .limit(10)
          .lean(),
        TeacherLeaveModel.find({ status: 'Pending' })
          .populate('teacherId', 'name subject mobile')
          .sort({ created_at: -1 })
          .limit(10)
          .lean(),
        ExamModel.find({
          $or: [{ status: 'Draft' }, { examDate: { $gte: todayStart } }],
        })
          .sort({ examDate: 1, created_at: -1 })
          .limit(10)
          .lean(),
        HomeworkModel.countDocuments({ status: 'Active', type: 'original' }),
        NoticeModel.find({ status: 'Active', type: 'original' })
          .sort({ publishDate: -1, created_at: -1 })
          .limit(5)
          .lean(),
      ]);

      const effectiveAttendance = resolveEffectiveAttendance(todayAttendanceDocs);
      const presentToday = effectiveAttendance.filter((a) => a.status === 'Present').length;
      const absentToday = effectiveAttendance.filter((a) => a.status === 'Absent').length;

      const effectiveTeacherAttendance = resolveEffectiveTeacherAttendance(
        todayTeacherAttendanceDocs
      );
      const teachersPresent = effectiveTeacherAttendance.filter(
        (t) => t.status === 'Present'
      ).length;

      const leaveRequests = [
        ...pendingTeacherLeaves.map((l) => ({
          id: String(l._id),
          leaveType: 'teacher',
          applicantName: (l.teacherId && l.teacherId.name) || l.appliedBy || 'Teacher',
          subtitle: (l.teacherId && l.teacherId.subject) || 'Faculty',
          fromDate: l.fromDate,
          toDate: l.toDate,
          reason: l.reason,
          status: l.status,
        })),
        ...pendingStudentLeaves.map((l) => ({
          id: String(l._id),
          leaveType: 'student',
          applicantName:
            (l.studentId && (l.studentId.student_name || l.studentId.name)) ||
            l.appliedBy ||
            'Student',
          subtitle:
            (l.studentId && (l.studentId.class_name || l.studentId.className)) || 'Student',
          fromDate: l.fromDate,
          toDate: l.toDate,
          reason: l.reason,
          status: l.status,
        })),
      ];

      const upcomingExams = upcomingExamsList.map((e) => ({
        id: String(e._id),
        name: e.name,
        className: e.className,
        academicYear: e.academicYear,
        examDate: e.examDate,
        status: e.status,
      }));

      const notices = recentNotices.map((n) => ({
        id: String(n._id),
        title: n.title,
        className: n.className || 'All',
        priority: n.priority || 'Normal',
        publishDate: n.publishDate,
        status: n.status,
      }));

      return res.json({
        success: true,
        data: {
          stats: {
            presentToday,
            absentToday,
            teachersPresent,
            pendingLeaves: leaveRequests.length,
            upcomingExams: upcomingExams.length,
            pendingHomework: pendingHomeworkCount,
          },
          leaveRequests,
          upcomingExams,
          notices,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: 'Unable to load principal dashboard summary.',
        error: { code: 'SERVER_ERROR', message: 'Unable to load principal dashboard summary.' },
      });
    }
  }

  return { getOwnerSummary, getPrincipalSummary };
}

module.exports = { createRoleDashboardController };

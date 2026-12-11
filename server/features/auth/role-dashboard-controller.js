const { Student } = require('../student/student-model');
const { Teacher } = require('../teachers/teacher-model');
const { FeePayment } = require('../fees/fee-payment-model');
const { FeeStructure } = require('../fees/fee-structure-model');
const { Enquiry } = require('../enquiry/enquiry-model');
const { Admission } = require('../admission/admission-model');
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
  EnquiryModel = Enquiry,
  AdmissionModel = Admission,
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

  async function getAccountantSummary(req, res) {
    try {
      const todayStart = startOfDay(new Date());
      const todayEnd = endOfDay(new Date());

      const [activeStudents, feeStructures, allPayments, todayPayments] = await Promise.all([
        StudentModel.find({ status: 'active' })
          .select('_id student_name class_name section mobile parent_name')
          .lean(),
        FeeStructureModel.find({}).lean(),
        FeePaymentModel.find({})
          .populate('studentId', 'student_name class_name section mobile')
          .sort({ paymentDate: -1 })
          .lean(),
        FeePaymentModel.find({ paymentDate: { $gte: todayStart, $lte: todayEnd } })
          .populate('studentId', 'student_name class_name section mobile')
          .sort({ paymentDate: -1 })
          .lean(),
      ]);

      const collectedToday = roundCurrency(
        todayPayments.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0)
      );
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const collectedThisMonth = roundCurrency(
        allPayments
          .filter((p) => p.paymentDate && new Date(p.paymentDate) >= monthStart)
          .reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0)
      );
      const receiptsToday = todayPayments.filter((p) => p.type !== 'correction').length;
      const totalReceipts = allPayments.filter((p) => p.type !== 'correction').length;

      const paidByStudent = new Map();
      for (const p of allPayments) {
        const sid = p.studentId ? String(p.studentId._id || p.studentId) : '';
        if (!sid) continue;
        paidByStudent.set(sid, (paidByStudent.get(sid) || 0) + (Number(p.amountPaid) || 0));
      }

      const dueList = [];
      let totalPending = 0;
      for (const s of activeStudents) {
        const structure = pickFeeStructureForClass(feeStructures, s.class_name);
        const totalFee = structure
          ? Number(structure.totalAmount || structure.totalFee || structure.amount || 0)
          : 0;
        const paidAmount = roundCurrency(paidByStudent.get(String(s._id)) || 0);
        const dueAmount = roundCurrency(Math.max(0, totalFee - paidAmount));
        if (dueAmount > 0) {
          totalPending += dueAmount;
          dueList.push({
            studentId: String(s._id),
            studentName: s.student_name || 'Student',
            parentName: s.parent_name || '-',
            mobile: s.mobile || '',
            className: s.class_name || '-',
            section: s.section || '-',
            totalFee: roundCurrency(totalFee),
            paidAmount,
            dueAmount,
          });
        }
      }

      totalPending = roundCurrency(totalPending);

      const recentPayments = (todayPayments.length > 0 ? todayPayments : allPayments).slice(0, 10).map((p) => ({
        id: String(p._id),
        receiptNo: p.receiptNo || '-',
        studentId: p.studentId ? String(p.studentId._id || p.studentId) : '',
        studentName: (p.studentId && (p.studentId.student_name || p.studentId.name)) || 'Student',
        className: (p.studentId && (p.studentId.class_name || p.studentId.className)) || '-',
        amountPaid: roundCurrency(p.amountPaid),
        paymentMode: p.paymentMode || 'Cash',
        paymentDate: p.paymentDate,
        type: p.type || 'payment',
      }));

      return res.json({
        success: true,
        data: {
          stats: {
            collectedToday,
            collectedThisMonth,
            pendingToday: totalPending,
            dueThisMonth: totalPending,
            receiptsToday,
            totalReceipts,
          },
          dueList,
          recentPayments,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: 'Unable to load accountant dashboard summary.',
        error: { code: 'SERVER_ERROR', message: 'Unable to load accountant dashboard summary.' },
      });
    }
  }

  async function getReceptionistSummary(req, res) {
    try {
      const todayStart = startOfDay(new Date());
      const todayEnd = endOfDay(new Date());

      const [allEnquiries, admissionsToday] = await Promise.all([
        EnquiryModel.find({}).sort({ created_at: -1, createdAt: -1 }).lean(),
        AdmissionModel.countDocuments({
          $or: [
            { admission_date: { $gte: todayStart, $lte: todayEnd } },
            { created_at: { $gte: todayStart, $lte: todayEnd } },
          ],
        }),
      ]);

      const newEnquiriesToday = allEnquiries.filter((e) => {
        const created = new Date(e.created_at || e.createdAt || 0);
        return created >= todayStart && created <= todayEnd;
      }).length;

      const followUpStatuses = new Set(['new', 'followup', 'visited']);
      const followUpPending = allEnquiries.filter((e) => followUpStatuses.has(e.status)).length;
      const callsPending = allEnquiries.filter(
        (e) => e.status === 'new' || e.status === 'followup'
      ).length;

      const enquiries = allEnquiries.slice(0, 25).map((e) => ({
        id: String(e._id),
        studentName: e.student_name || '-',
        parentName: e.parent_name || '-',
        mobile: e.mobile || '',
        className: e.class_seeking || '-',
        source: e.source || 'Walk-in',
        status: e.status || 'new',
        followupDate: e.followup_date || null,
        nextFollowupDate: e.next_followup_date || null,
        remark: e.followup_remark || e.remark || '',
        createdAt: e.created_at || e.createdAt || null,
      }));

      return res.json({
        success: true,
        data: {
          stats: {
            newEnquiriesToday,
            followUpPending,
            admissionsToday,
            callsPending,
          },
          enquiries,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: 'Unable to load receptionist dashboard summary.',
        error: { code: 'SERVER_ERROR', message: 'Unable to load receptionist dashboard summary.' },
      });
    }
  }

  return { getOwnerSummary, getPrincipalSummary, getAccountantSummary, getReceptionistSummary };
}

module.exports = { createRoleDashboardController };

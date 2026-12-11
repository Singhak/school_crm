const { Student } = require('../student/student-model');
const { FeePayment } = require('../fees/fee-payment-model');
const { FeeStructure } = require('../fees/fee-structure-model');
const { Attendance } = require('../attendance/attendance-model');
const { Teacher } = require('../teachers/teacher-model');
const { TeacherAttendance } = require('../teachers/teacher-attendance-model');
const { Exam } = require('../exams/exam-model');
const { resolveEffectiveAttendance } = require('../attendance/attendance-utils');
const { resolveEffectiveTeacherAttendance } = require('../teachers/teacher-correction-controller');

function roundCurrency(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function formatDateYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortLabel(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(date.getDate()).padStart(2, '0')} ${months[date.getMonth()]}`;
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

function parseDateAndRange(dateRaw, daysRaw, rangeRaw) {
  let days = 1;
  const rangeStr = String(rangeRaw || '').trim().toLowerCase();
  if (rangeStr === '7d' || rangeStr === '7') days = 7;
  else if (rangeStr === '30d' || rangeStr === '30') days = 30;
  else if (rangeStr === 'today' || rangeStr === '1') days = 1;

  if (daysRaw !== undefined && daysRaw !== null && String(daysRaw).trim() !== '') {
    const parsedDays = Number(daysRaw);
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 90) {
      return { error: 'Days 1 se 90 ke beech hona chahiye' };
    }
    days = parsedDays;
  }

  let targetDate = new Date();
  const raw = dateRaw !== undefined && dateRaw !== null ? String(dateRaw).trim() : '';

  if (raw) {
    const lower = raw.toLowerCase();
    if (lower === 'today') {
      days = 1;
    } else if (lower === '7d' || lower === 'last7') {
      days = 7;
    } else if (lower === '30d' || lower === 'last30') {
      days = 30;
    } else {
      const parsed = new Date(raw);
      if (Number.isNaN(parsed.getTime())) {
        return { error: 'Date sahi nahi hai' };
      }
      targetDate = parsed;
    }
  }

  const endDate = endOfDay(targetDate);
  const startDate = startOfDay(targetDate);
  startDate.setDate(startDate.getDate() - (days - 1));

  return { targetDate, startDate, endDate, days, error: null };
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

function createDashboardController({
  StudentModel = Student,
  FeePaymentModel = FeePayment,
  FeeStructureModel = FeeStructure,
  AttendanceModel = Attendance,
  TeacherModel = Teacher,
  TeacherAttendanceModel = TeacherAttendance,
  ExamModel = Exam,
} = {}) {
  async function getSummary(req, res) {
    try {
      const { targetDate, startDate, endDate, days, error } = parseDateAndRange(
        req.query.date,
        req.query.days,
        req.query.range
      );

      if (error) {
        return res.status(400).json({
          success: false,
          message: error,
          error: { code: 'VALIDATION_ERROR', message: error },
        });
      }

      const [
        activeStudents,
        activeTeachersCount,
        feeStructures,
        allFeePayments,
        rangeFeePayments,
        rangeStudentAttendance,
        rangeTeacherAttendance,
      ] = await Promise.all([
        StudentModel.find({ status: 'active' }).select('_id class_name'),
        TeacherModel.countDocuments({ status: 'Active' }),
        FeeStructureModel.find({}),
        FeePaymentModel.find({}).select('studentId amountPaid'),
        FeePaymentModel.find({ paymentDate: { $gte: startDate, $lte: endDate } }).select('amountPaid'),
        AttendanceModel.find({ date: { $gte: startDate, $lte: endDate } }),
        TeacherAttendanceModel.find({ date: { $gte: startDate, $lte: endDate } }),
      ]);

      const totalStudents = (activeStudents || []).length;
      const totalTeachers = Number(activeTeachersCount) || 0;

      const feesCollectedToday = roundCurrency(
        (rangeFeePayments || []).reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0)
      );

      const paidByStudent = new Map();
      for (const payment of allFeePayments || []) {
        const key = String(payment.studentId);
        paidByStudent.set(
          key,
          roundCurrency((paidByStudent.get(key) || 0) + (Number(payment.amountPaid) || 0))
        );
      }

      let pendingFees = 0;
      for (const student of activeStudents || []) {
        const fs = pickFeeStructureForClass(feeStructures, student.class_name);
        const totalFee = fs ? roundCurrency(fs.totalAmount) : 0;
        const paid = paidByStudent.get(String(student._id)) || 0;
        pendingFees = roundCurrency(pendingFees + Math.max(0, roundCurrency(totalFee - paid)));
      }

      const effectiveStudentAtt = resolveEffectiveAttendance(rangeStudentAttendance || []);
      const presentToday = effectiveStudentAtt.filter((r) => r.status === 'Present').length;
      const studentMarkedCount = effectiveStudentAtt.length;
      const avgAttendancePercent =
        studentMarkedCount > 0
          ? Math.round((presentToday / studentMarkedCount) * 1000) / 10
          : 0;

      const effectiveTeacherAtt = resolveEffectiveTeacherAttendance(rangeTeacherAttendance || []);
      const presentTeachers = effectiveTeacherAtt.filter((r) => r.status === 'Present').length;
      const teacherMarkedCount = effectiveTeacherAtt.length;

      const hasActivityData =
        feesCollectedToday > 0 || studentMarkedCount > 0 || teacherMarkedCount > 0;

      return res.json({
        success: true,
        data: {
          date: formatDateYMD(targetDate),
          startDate: formatDateYMD(startDate),
          endDate: formatDateYMD(endDate),
          days,
          totalStudents,
          presentToday,
          feesCollectedToday,
          totalTeachers,
          presentTeachers,
          pendingFees,
          avgAttendancePercent,
          studentMarkedCount,
          teacherMarkedCount,
          hasActivityData,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: 'Dashboard summary load karne me error aaya',
        error: { code: 'SERVER_ERROR', message: err.message },
      });
    }
  }

  async function getRecent(req, res) {
    try {
      const limitRaw = req.query.limit !== undefined ? Number(req.query.limit) : 5;
      const limit = Number.isInteger(limitRaw) && limitRaw > 0 && limitRaw <= 20 ? limitRaw : 5;

      const todayStart = startOfDay(new Date());

      const [
        recentAdmissionsRaw,
        recentPaymentsRaw,
        recentAttendanceRaw,
        upcomingExamsRaw,
      ] = await Promise.all([
        StudentModel.find({ status: 'active' })
          .sort({ created_at: -1 })
          .limit(limit)
          .select('student_name admission_no class_name section created_at'),
        FeePaymentModel.find({ type: { $ne: 'correction' } })
          .sort({ paymentDate: -1, created_at: -1 })
          .limit(limit)
          .populate('studentId', 'student_name admission_no class_name section'),
        AttendanceModel.find({})
          .sort({ date: -1, markedAt: -1 })
          .limit(limit * 6)
          .populate('studentId', 'student_name admission_no class_name section roll_no'),
        ExamModel.find({ examDate: { $gte: todayStart } })
          .sort({ examDate: 1 })
          .limit(limit)
          .select('name className academicYear examDate status subjects'),
      ]);

      const effectiveAttendance = resolveEffectiveAttendance(recentAttendanceRaw || []);
      const recentAbsent = effectiveAttendance
        .filter((r) => r.status === 'Absent')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, limit)
        .map((r) => ({
          _id: r._id,
          studentId: r.studentId && r.studentId._id ? r.studentId._id : r.studentId,
          studentName: r.studentId && r.studentId.student_name ? r.studentId.student_name : 'Student',
          className: r.className || (r.studentId && r.studentId.class_name) || '',
          section: (r.studentId && r.studentId.section) || '',
          date: r.date,
          status: r.status,
        }));

      const recentAdmissions = (recentAdmissionsRaw || []).map((s) => ({
        _id: s._id,
        studentName: s.student_name,
        admissionNo: s.admission_no,
        className: s.class_name,
        section: s.section,
        createdAt: s.created_at,
      }));

      const recentFeePayments = (recentPaymentsRaw || []).map((p) => ({
        _id: p._id,
        receiptNo: p.receiptNo,
        amountPaid: p.amountPaid,
        paymentMode: p.paymentMode,
        paymentDate: p.paymentDate,
        studentName: p.studentId && p.studentId.student_name ? p.studentId.student_name : 'Student',
        className: p.studentId && p.studentId.class_name ? p.studentId.class_name : '',
      }));

      const upcomingExams = (upcomingExamsRaw || []).map((e) => ({
        _id: e._id,
        name: e.name,
        className: e.className,
        academicYear: e.academicYear,
        examDate: e.examDate,
        status: e.status,
        subjectCount: Array.isArray(e.subjects) ? e.subjects.length : 0,
      }));

      return res.json({
        success: true,
        data: {
          recentAdmissions,
          recentFeePayments,
          recentAbsent,
          upcomingExams,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: 'Recent lists load karne me error aaya',
        error: { code: 'SERVER_ERROR', message: err.message },
      });
    }
  }

  async function getCharts(req, res) {
    try {
      const daysRaw = req.query.days !== undefined ? req.query.days : '7';
      const { startDate, endDate, days, error } = parseDateAndRange(
        req.query.date,
        daysRaw,
        null
      );

      if (error) {
        return res.status(400).json({
          success: false,
          message: error,
          error: { code: 'VALIDATION_ERROR', message: error },
        });
      }

      const [payments, attendances] = await Promise.all([
        FeePaymentModel.find({ paymentDate: { $gte: startDate, $lte: endDate } }).select(
          'amountPaid paymentDate'
        ),
        AttendanceModel.find({ date: { $gte: startDate, $lte: endDate } }),
      ]);

      const feesByDay = new Map();
      for (const p of payments || []) {
        if (!p.paymentDate) continue;
        const key = formatDateYMD(new Date(p.paymentDate));
        feesByDay.set(key, roundCurrency((feesByDay.get(key) || 0) + (Number(p.amountPaid) || 0)));
      }

      const effectiveAtt = resolveEffectiveAttendance(attendances || []);
      const attByDay = new Map();
      for (const rec of effectiveAtt) {
        const key = formatDateYMD(new Date(rec.date));
        const bucket = attByDay.get(key) || { present: 0, absent: 0, totalMarked: 0 };
        bucket.totalMarked += 1;
        if (rec.status === 'Present') bucket.present += 1;
        else if (rec.status === 'Absent') bucket.absent += 1;
        attByDay.set(key, bucket);
      }

      const feesChart = [];
      const attendanceChart = [];

      for (let i = 0; i < days; i += 1) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const key = formatDateYMD(d);
        const label = formatShortLabel(d);

        feesChart.push({
          date: key,
          label,
          amount: feesByDay.get(key) || 0,
        });

        const att = attByDay.get(key) || { present: 0, absent: 0, totalMarked: 0 };
        const percentage =
          att.totalMarked > 0 ? Math.round((att.present / att.totalMarked) * 1000) / 10 : 0;

        attendanceChart.push({
          date: key,
          label,
          present: att.present,
          absent: att.absent,
          totalMarked: att.totalMarked,
          percentage,
        });
      }

      return res.json({
        success: true,
        data: {
          days,
          feesChart,
          attendanceChart,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: 'Charts load karne me error aaya',
        error: { code: 'SERVER_ERROR', message: err.message },
      });
    }
  }

  return {
    getSummary,
    getRecent,
    getCharts,
  };
}

module.exports = {
  createDashboardController,
  parseDateAndRange,
};

const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const { School } = require('../features/auth/school-model');
const { User } = require('../features/auth/user-model');
const { Teacher } = require('../features/teachers/teacher-model');
const { TeacherAssign } = require('../features/teachers/teacher-assign-model');
const { Enquiry } = require('../features/enquiry/enquiry-model');
const { Student } = require('../features/student/student-model');
const { Admission } = require('../features/admission/admission-model');
const { FeeStructure } = require('../features/fees/fee-structure-model');
const { FeePayment } = require('../features/fees/fee-payment-model');
const { Attendance } = require('../features/attendance/attendance-model');
const { Homework } = require('../features/dashboard/homework-model');
const { Notice } = require('../features/dashboard/notice-model');
const { Exam } = require('../features/exams/exam-model');
const { Marks } = require('../features/exams/marks-model');

const DEMO_EMAIL = (process.env.DEMO_ADMIN_EMAIL || 'admin@school.com').trim().toLowerCase();
const rawMobile = String(process.env.DEMO_ADMIN_MOBILE || '9999999999').replace(/\D/g, '');
const DEMO_MOBILE = /^\d{10}$/.test(rawMobile) ? rawMobile : '9999999999';
const DEMO_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || 'admin123';

function daysAgo(days, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function daysAhead(days, hour = 17, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function dateOnlyDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function upsertUser({ name, mobile, email, role, extraRoles = [], passwordHash, schoolId }) {
  let user = await User.findOne({ $or: [{ mobile }, { email }] });
  if (!user) {
    user = await User.create({
      name,
      mobile,
      email,
      role,
      extraRoles,
      passwordHash,
      schoolId,
      needsRoleMigration: false,
      isActive: true,
    });
  } else {
    user.name = name;
    user.mobile = mobile;
    user.email = email;
    user.role = role;
    user.extraRoles = extraRoles;
    user.passwordHash = passwordHash;
    user.schoolId = schoolId;
    user.needsRoleMigration = false;
    user.isActive = true;
    await user.save();
  }
  return user;
}

async function seedDemo() {
  await connectDB();

  // 1. Upsert Demo Public School (Session 2026-27)
  let school = await School.findOne({ principalMobile: DEMO_MOBILE });
  if (!school) {
    school = await School.create({
      name: 'Demo Public School',
      city: 'Delhi',
      medium: 'Both',
      totalStudents: 450,
      principalName: 'Demo Admin',
      principalMobile: DEMO_MOBILE,
      onboardingToken: `demo-${crypto.randomBytes(12).toString('hex')}`,
      onboardingTokenExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      onboardingComplete: true,
      onboardingStep: 4,
    });
  } else {
    school.name = 'Demo Public School';
    school.city = 'Delhi';
    school.medium = 'Both';
    school.totalStudents = 450;
    school.principalName = 'Demo Admin';
    school.onboardingComplete = true;
    school.onboardingStep = 4;
    await school.save();
  }

  // 2. Upsert 6 Role-Linked Demo Users + Rohit Verma (second teacher)
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await upsertUser({
    name: 'Rajesh Singh',
    mobile: '9876543215',
    email: 'owner@demo.com',
    role: 'Owner',
    passwordHash,
    schoolId: school._id,
  });

  await upsertUser({
    name: 'Meena Iyer',
    mobile: '9876543214',
    email: 'principal@demo.com',
    role: 'Principal',
    passwordHash,
    schoolId: school._id,
  });

  await upsertUser({
    name: 'Suresh Gupta',
    mobile: '9876543213',
    email: 'accountant@demo.com',
    role: 'Accountant',
    passwordHash,
    schoolId: school._id,
  });

  await upsertUser({
    name: 'Ritu Verma',
    mobile: '9876543211',
    email: 'receptionist@demo.com',
    role: 'Receptionist',
    passwordHash,
    schoolId: school._id,
  });

  await upsertUser({
    name: 'Priya Sharma',
    mobile: '9876543212',
    email: 'priya@demo.com',
    role: 'Teacher',
    passwordHash,
    schoolId: school._id,
  });

  await upsertUser({
    name: 'Rohit Verma',
    mobile: '9876500002',
    email: 'rohit@demoschool.com',
    role: 'Teacher',
    passwordHash,
    schoolId: school._id,
  });

  const anilUser = await upsertUser({
    name: 'Anil Singh',
    mobile: '9876543210',
    email: 'anil@demo.com',
    role: 'Parent',
    passwordHash,
    schoolId: school._id,
  });

  // 3. Clear old demo domain records for idempotent clean slate
  await Promise.all([
    TeacherAssign.deleteMany({}),
    Teacher.deleteMany({}),
    FeePayment.deleteMany({}),
    FeeStructure.deleteMany({}),
    Attendance.deleteMany({}),
    Homework.deleteMany({}),
    Notice.deleteMany({}),
    Marks.deleteMany({}),
    Exam.deleteMany({}),
    Admission.deleteMany({}),
    Student.deleteMany({}),
    Enquiry.deleteMany({}),
  ]);

  // 4. Teachers & Assigned Classes
  const [priyaTeacher, rohitTeacher] = await Teacher.create([
    {
      name: 'Priya Sharma',
      mobile: '9876543212',
      subjects: ['Maths', 'Hindi'],
      qualification: 'M.Sc, B.Ed',
      joiningDate: new Date('2023-04-01T00:00:00Z'),
      status: 'Active',
      salary: 32000,
    },
    {
      name: 'Rohit Verma',
      mobile: '9876500002',
      subjects: ['Science', 'English'],
      qualification: 'B.Sc, B.Ed',
      joiningDate: new Date('2024-04-01T00:00:00Z'),
      status: 'Active',
      salary: 30000,
    },
  ]);

  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const assignDocs = [];
  for (const day of weekdays) {
    assignDocs.push(
      {
        teacherId: priyaTeacher._id,
        className: 'Class 5-A',
        subject: 'Maths',
        day,
        period: 1,
        startTime: '08:30',
        endTime: '09:15',
      },
      {
        teacherId: priyaTeacher._id,
        className: 'Class 5-A',
        subject: 'Hindi',
        day,
        period: 2,
        startTime: '09:15',
        endTime: '10:00',
      },
      {
        teacherId: rohitTeacher._id,
        className: 'Class 6-B',
        subject: 'Science',
        day,
        period: 1,
        startTime: '08:30',
        endTime: '09:15',
      },
      {
        teacherId: rohitTeacher._id,
        className: 'Class 6-B',
        subject: 'English',
        day,
        period: 2,
        startTime: '09:15',
        endTime: '10:00',
      }
    );
  }
  await TeacherAssign.insertMany(assignDocs);

  // 5. Fee Structures (Session 2026-27)
  const [feeClass5, feeClass6] = await FeeStructure.create([
    {
      className: 'Class 5',
      academicYear: '2026-27',
      feeItems: [
        { name: 'Tuition Fee', amount: 9000, type: 'annual' },
        { name: 'Development Fee', amount: 2000, type: 'annual' },
        { name: 'Activity Fee', amount: 1000, type: 'annual' },
      ],
      totalAmount: 12000,
      isActive: true,
    },
    {
      className: 'Class 6',
      academicYear: '2026-27',
      feeItems: [
        { name: 'Tuition Fee', amount: 11000, type: 'annual' },
        { name: 'Lab & Library Fee', amount: 2500, type: 'annual' },
        { name: 'Activity Fee', amount: 1500, type: 'annual' },
      ],
      totalAmount: 15000,
      isActive: true,
    },
  ]);

  // 6. Enquiries (3 enquiries across 3 distinct stages: New, Follow-up, Admitted)
  await Enquiry.create([
    {
      student_name: 'Pooja Singh',
      class_seeking: 'Class 6',
      parent_name: 'Rajesh Singh',
      mobile: '9876543220',
      source: 'Walk-in',
      status: 'new',
      followup_date: new Date('2026-12-12T10:00:00Z'),
      next_followup_date: new Date('2026-12-12T10:00:00Z'),
      remark: 'Visited school campus for Class 6 admission.',
    },
    {
      student_name: 'Aman Kumar',
      class_seeking: 'Class 5',
      parent_name: 'Manoj Kumar',
      mobile: '9876543221',
      source: 'Phone',
      status: 'followup',
      followup_date: new Date('2026-12-13T11:00:00Z'),
      next_followup_date: new Date('2026-12-13T11:00:00Z'),
      followup_remark: 'Spoke twice on phone; parent plans to visit on Saturday.',
    },
    {
      student_name: 'Neha Patel',
      class_seeking: 'Class 5',
      parent_name: 'Kiran Patel',
      mobile: '9876543222',
      source: 'Walk-in',
      status: 'admitted',
      followup_date: new Date('2026-12-10T10:00:00Z'),
      remark: 'Admitted on 10 Dec 2026.',
    },
  ]);

  // 7. Students (Exactly 5 Demo Students)
  const [aarav, ananya, rohan, sneha, vikash] = await Student.create([
    {
      admission_no: 'DPS-2026-001',
      enquiryId: new mongoose.Types.ObjectId(),
      parentId: anilUser._id,
      student_name: 'Aarav Singh',
      gender: 'Male',
      mobile: '9876543210',
      parent_name: 'Anil Singh',
      class_name: 'Class 5',
      section: 'A',
      roll_no: '1',
      status: 'active',
    },
    {
      admission_no: 'DPS-2026-002',
      enquiryId: new mongoose.Types.ObjectId(),
      student_name: 'Ananya Sharma',
      gender: 'Female',
      mobile: '9876543211',
      parent_name: 'Sunita Sharma',
      class_name: 'Class 5',
      section: 'A',
      roll_no: '2',
      status: 'active',
    },
    {
      admission_no: 'DPS-2026-003',
      enquiryId: new mongoose.Types.ObjectId(),
      student_name: 'Rohan Gupta',
      gender: 'Male',
      mobile: '9876543212',
      parent_name: 'Ramesh Gupta',
      class_name: 'Class 6',
      section: 'B',
      roll_no: '1',
      status: 'active',
    },
    {
      admission_no: 'DPS-2026-004',
      enquiryId: new mongoose.Types.ObjectId(),
      student_name: 'Sneha Verma',
      gender: 'Female',
      mobile: '9876543213',
      parent_name: 'Kavita Verma',
      class_name: 'Class 6',
      section: 'B',
      roll_no: '2',
      status: 'active',
    },
    {
      admission_no: 'DPS-2026-005',
      enquiryId: new mongoose.Types.ObjectId(),
      student_name: 'Vikash Yadav',
      gender: 'Male',
      mobile: '9876543214',
      parent_name: 'Suresh Yadav',
      class_name: 'Class 5',
      section: 'A',
      roll_no: '3',
      status: 'active',
    },
  ]);

  // 8. Fee Payments (Coherent with 12000/8000/4000 for Aarav & 7-day chart)
  await FeePayment.create([
    {
      studentId: aarav._id,
      feeStructureId: feeClass5._id,
      type: 'payment',
      amountPaid: 3000,
      paymentMode: 'Cash',
      receiptNo: 'R-100',
      paymentDate: new Date('2026-11-15T10:30:00Z'),
      remark: 'First installment',
      collectedBy: 'Accountant',
    },
    {
      studentId: aarav._id,
      feeStructureId: feeClass5._id,
      type: 'payment',
      amountPaid: 5000,
      paymentMode: 'UPI',
      receiptNo: 'R-101',
      paymentDate: new Date('2026-12-05T11:15:00Z'),
      remark: 'Second installment via UPI',
      collectedBy: 'Accountant',
    },
    {
      studentId: ananya._id,
      feeStructureId: feeClass5._id,
      type: 'payment',
      amountPaid: 12000,
      paymentMode: 'Cash',
      receiptNo: 'R-102',
      paymentDate: new Date('2026-12-01T10:00:00Z'),
      remark: 'Full annual fee paid',
      collectedBy: 'Accountant',
    },
    {
      studentId: rohan._id,
      feeStructureId: feeClass6._id,
      type: 'payment',
      amountPaid: 5000,
      paymentMode: 'Card',
      receiptNo: 'R-103',
      paymentDate: new Date('2026-12-03T12:00:00Z'),
      remark: 'First installment via Card',
      collectedBy: 'Accountant',
    },
    {
      studentId: vikash._id,
      feeStructureId: feeClass5._id,
      type: 'payment',
      amountPaid: 6000,
      paymentMode: 'Cash',
      receiptNo: 'R-104',
      paymentDate: new Date('2026-12-02T09:45:00Z'),
      remark: 'Half-yearly fee paid',
      collectedBy: 'Accountant',
    },
  ]);

  // 9. Attendance (Last 5 days: Aarav 4/5 with 09 Dec Absent, Ananya 5/5, Rohan 3/5)
  const attendanceRecords = [];
  const aaravStatuses = ['Present', 'Present', 'Absent', 'Present', 'Present']; // index 2 = 2 days ago (09 Dec 2026)
  const ananyaStatuses = ['Present', 'Present', 'Present', 'Present', 'Present'];
  const rohanStatuses = ['Present', 'Absent', 'Present', 'Absent', 'Present'];

  for (let i = 0; i < 5; i += 1) {
    const dayDate = dateOnlyDaysAgo(4 - i); // 4 days ago .. today
    attendanceRecords.push(
      {
        studentId: aarav._id,
        className: 'Class 5',
        date: dayDate,
        status: aaravStatuses[i],
        type: 'original',
        markedBy: 'Priya Sharma',
      },
      {
        studentId: ananya._id,
        className: 'Class 5',
        date: dayDate,
        status: ananyaStatuses[i],
        type: 'original',
        markedBy: 'Priya Sharma',
      },
      {
        studentId: rohan._id,
        className: 'Class 6',
        date: dayDate,
        status: rohanStatuses[i],
        type: 'original',
        markedBy: 'Rohit Verma',
      }
    );
  }
  await Attendance.insertMany(attendanceRecords);

  // 10. Homework
  await Homework.create([
    {
      className: 'Class 5-A',
      subject: 'Maths',
      title: 'Maths Ch-4',
      description: 'Complete Chapter 4 Fractions Exercise 4.2 (Questions 1 to 10).',
      dueDate: daysAhead(2),
      assignedBy: 'Priya Sharma',
      status: 'Active',
      type: 'original',
    },
    {
      className: 'Class 5-A',
      subject: 'Hindi',
      title: 'Hindi Ch-2',
      description: 'Read Chapter 2 and write answers to exercise questions in notebook.',
      dueDate: daysAhead(2),
      assignedBy: 'Priya Sharma',
      status: 'Active',
      type: 'original',
    },
    {
      className: 'Class 6-B',
      subject: 'Science',
      title: 'Science Ch-5',
      description: 'Draw diagram of filtration process and list 5 separation examples.',
      dueDate: daysAhead(2),
      assignedBy: 'Rohit Verma',
      status: 'Active',
      type: 'original',
    },
  ]);

  // 11. Notices
  await Notice.create([
    {
      title: 'Winter Uniform Reminder',
      message: 'Students are requested to wear full winter uniform starting Monday.',
      className: 'All',
      publishDate: daysAgo(1),
      priority: 'Important',
      createdBy: 'Demo Admin',
      status: 'Active',
      type: 'original',
    },
    {
      title: 'Class 5-A Parent-Teacher Meeting',
      message: 'PTM for Class 5-A will be held on Saturday from 9:30 AM to 12:30 PM.',
      className: 'Class 5-A',
      publishDate: new Date(),
      priority: 'Normal',
      createdBy: 'Priya Sharma',
      status: 'Active',
      type: 'original',
    },
  ]);

  // 12. Exams
  await Exam.create([
    {
      name: 'Unit Test',
      className: 'Class 5',
      academicYear: '2026-27',
      examDate: daysAhead(5),
      subjects: [
        { subject: 'Maths', totalMarks: 100 },
        { subject: 'Hindi', totalMarks: 100 },
      ],
      status: 'Draft',
    },
    {
      name: 'Unit Test',
      className: 'Class 6',
      academicYear: '2026-27',
      examDate: daysAhead(5),
      subjects: [
        { subject: 'Science', totalMarks: 100 },
        { subject: 'English', totalMarks: 100 },
      ],
      status: 'Draft',
    },
  ]);

  console.log('Demo seed completed successfully for Demo Public School (Session 2026-27):');
  console.log('  Teachers:   2 (Priya Sharma -> Class 5-A, Rohit Verma -> Class 6-B)');
  console.log('  Students:   5 (Aarav Singh, Ananya Sharma, Rohan Gupta, Sneha Verma, Vikash Yadav)');
  console.log('  Enquiries:  3 (Pooja Singh [new], Aman Kumar [followup], Neha Patel [admitted])');
  console.log('  Payments:   5 (Receipts R-100 to R-104; Aarav Paid 8000 / Due 4000)');
  console.log('  Attendance: 15 records (last 5 days)');
  console.log('  Homework:   3 active assignments');
  console.log('  Notices:    2 active notices');

  process.exit(0);
}

seedDemo().catch((err) => {
  console.error('Failed to run demo seed:', err);
  process.exit(1);
});

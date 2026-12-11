// School CRM - Server Entry Point
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();
const connectDB = require('./config/db');
const authRoutes = require('./features/auth/auth-routes');
const userRoutes = require('./features/auth/user-routes');
const leadSchoolRoutes = require('./features/auth/lead-school-routes');
const onboardingRoutes = require('./features/auth/onboarding-routes');
const notificationRoutes = require('./features/auth/notification-routes');
const roleDashboardRoutes = require('./features/auth/role-dashboard-routes');
const enquiryRoutes = require('./features/enquiry/enquiry-routes');
const admissionRoutes = require('./features/admission/admission-routes');
const studentRoutes = require('./features/student/student-routes');
const feeStructureRoutes = require('./features/fees/fee-structure-routes');
const feePaymentRoutes = require('./features/fees/fee-payment-routes');
const feeReminderRoutes = require('./features/fees/fee-reminder-routes');
const feeReportRoutes = require('./features/fees/fee-report-routes');
const attendanceRoutes = require('./features/attendance/attendance-routes');
const teacherRoutes = require('./features/teachers/teacher-routes');
const examRoutes = require('./features/exams/exam-routes');
const dashboardRoutes = require('./features/dashboard/dashboard-routes');
const noticeRoutes = require('./features/dashboard/notice-routes');
const homeworkRoutes = require('./features/dashboard/homework-routes');
const parentRoutes = require('./features/parent/parent-routes');

const app = express();
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'School CRM API is running.', version: '1.0.0' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api', roleDashboardRoutes);
app.use('/api', leadSchoolRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/fees/structure', feeStructureRoutes);
app.use('/api', feePaymentRoutes);
app.use('/api', feeReminderRoutes);
app.use('/api', feeReportRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/homework', homeworkRoutes);
app.use('/api/parent', parentRoutes);

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  connectDB();
  app.listen(PORT, () => console.log('Server is running on port ' + PORT));
}

module.exports = app;

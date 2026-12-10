const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createAttendanceController } = require('./attendance-controller');
const { createAttendanceReportController } = require('./attendance-report-controller');
const { createAttendanceReminderController } = require('./attendance-reminder-controller');
const { createLeaveController } = require('./leave-controller');

function createAttendanceRouter(deps) {
  const router = express.Router();
  const controller = createAttendanceController(deps);
  const reportController = createAttendanceReportController(deps);
  const reminderController = createAttendanceReminderController(deps);
  const leaveController = createLeaveController(deps);
  const allowedRoles = ['admin', 'principal', 'teacher'];

  router.get('/', authCheck, roleCheck(allowedRoles), controller.getAttendance);
  router.get('/class-list', authCheck, roleCheck(allowedRoles), controller.getClassList);
  router.post('/mark', authCheck, roleCheck(allowedRoles), controller.markAttendance);

  router.get('/report/summary', authCheck, roleCheck(allowedRoles), reportController.getSummary);
  router.get(
    '/report/student-wise',
    authCheck,
    roleCheck(allowedRoles),
    reportController.getStudentWise
  );
  router.get('/report/class-wise', authCheck, roleCheck(allowedRoles), reportController.getClassWise);
  router.get('/report/daily', authCheck, roleCheck(allowedRoles), reportController.getDaily);

  router.get('/absent', authCheck, roleCheck(allowedRoles), reminderController.getAbsentList);
  router.post('/notify/bulk', authCheck, roleCheck(allowedRoles), reminderController.sendBulkAlerts);
  router.get('/notify/history', authCheck, roleCheck(allowedRoles), reminderController.getAlertHistory);
  router.post('/notify/:studentId', authCheck, roleCheck(allowedRoles), reminderController.sendAlertToStudent);

  router.post('/leave', authCheck, roleCheck(allowedRoles), leaveController.applyLeave);
  router.get('/leave', authCheck, roleCheck(allowedRoles), leaveController.getLeaves);
  router.put('/leave/:id/approve', authCheck, roleCheck(allowedRoles), leaveController.approveLeave);
  router.put('/leave/:id/reject', authCheck, roleCheck(allowedRoles), leaveController.rejectLeave);

  return router;
}

module.exports = createAttendanceRouter();
module.exports.createAttendanceRouter = createAttendanceRouter;

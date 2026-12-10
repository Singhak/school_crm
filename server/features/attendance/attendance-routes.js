const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createAttendanceController } = require('./attendance-controller');
const { createAttendanceReportController } = require('./attendance-report-controller');
const { createAttendanceReminderController } = require('./attendance-reminder-controller');

function createAttendanceRouter(deps) {
  const router = express.Router();
  const controller = createAttendanceController(deps);
  const reportController = createAttendanceReportController(deps);
  const reminderController = createAttendanceReminderController(deps);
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

  return router;
}

module.exports = createAttendanceRouter();
module.exports.createAttendanceRouter = createAttendanceRouter;

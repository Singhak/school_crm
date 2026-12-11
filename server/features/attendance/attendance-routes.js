const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createAttendanceController } = require('./attendance-controller');
const { createAttendanceReportController } = require('./attendance-report-controller');
const { createAttendanceReminderController } = require('./attendance-reminder-controller');
const { createLeaveController } = require('./leave-controller');
const { createAttendanceCorrectionController } = require('./attendance-correction-controller');

function createAttendanceRouter(deps) {
  const router = express.Router();
  const controller = createAttendanceController(deps);
  const reportController = createAttendanceReportController(deps);
  const reminderController = createAttendanceReminderController(deps);
  const leaveController = createLeaveController(deps);
  const correctionController = createAttendanceCorrectionController(deps);
  const adminRoles = ['admin', 'principal'];
  const allowedRoles = ['admin', 'principal', 'teacher'];
  const viewOnlyRoles = ['admin', 'owner', 'principal', 'teacher'];

  router.get('/', authCheck, roleCheck(viewOnlyRoles), controller.getAttendance);
  router.get('/class-list', authCheck, roleCheck(allowedRoles), controller.getClassList);
  router.post('/mark', authCheck, roleCheck(allowedRoles), controller.markAttendance);

  router.get('/report/summary', authCheck, roleCheck(viewOnlyRoles), reportController.getSummary);
  router.get(
    '/report/student-wise',
    authCheck,
    roleCheck(viewOnlyRoles),
    reportController.getStudentWise
  );
  router.get('/report/class-wise', authCheck, roleCheck(viewOnlyRoles), reportController.getClassWise);
  router.get('/report/daily', authCheck, roleCheck(viewOnlyRoles), reportController.getDaily);

  router.get('/absent', authCheck, roleCheck(allowedRoles), reminderController.getAbsentList);
  router.post('/notify/bulk', authCheck, roleCheck(allowedRoles), reminderController.sendBulkAlerts);
  router.get('/notify/history', authCheck, roleCheck(allowedRoles), reminderController.getAlertHistory);
  router.post('/notify/:studentId', authCheck, roleCheck(allowedRoles), reminderController.sendAlertToStudent);

  router.post('/leave', authCheck, roleCheck(allowedRoles), leaveController.applyLeave);
  router.get('/leave', authCheck, roleCheck(allowedRoles), leaveController.getLeaves);
  router.put('/leave/:id/approve', authCheck, roleCheck(adminRoles), leaveController.approveLeave);
  router.put('/leave/:id/reject', authCheck, roleCheck(adminRoles), leaveController.rejectLeave);

  router.get('/ledger', authCheck, roleCheck(allowedRoles), correctionController.getLedger);
  router.post(
    '/correction',
    authCheck,
    roleCheck(adminRoles),
    correctionController.createCorrection
  );
  router.get(
    '/correction/history',
    authCheck,
    roleCheck(allowedRoles),
    correctionController.getCorrectionHistory
  );

  router.delete('/', authCheck, roleCheck(allowedRoles), correctionController.blockDeleteAttendance);
  router.delete('/:id', authCheck, roleCheck(allowedRoles), correctionController.blockDeleteAttendance);

  return router;
}

module.exports = createAttendanceRouter();
module.exports.createAttendanceRouter = createAttendanceRouter;

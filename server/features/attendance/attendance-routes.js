const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createAttendanceController } = require('./attendance-controller');
const { createAttendanceReportController } = require('./attendance-report-controller');

function createAttendanceRouter(deps) {
  const router = express.Router();
  const controller = createAttendanceController(deps);
  const reportController = createAttendanceReportController(deps);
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

  return router;
}

module.exports = createAttendanceRouter();
module.exports.createAttendanceRouter = createAttendanceRouter;

const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createAttendanceController } = require('./attendance-controller');

function createAttendanceRouter(deps) {
  const router = express.Router();
  const controller = createAttendanceController(deps);
  const allowedRoles = ['admin', 'principal', 'teacher'];

  router.get('/', authCheck, roleCheck(allowedRoles), controller.getAttendance);
  router.get('/class-list', authCheck, roleCheck(allowedRoles), controller.getClassList);
  router.post('/mark', authCheck, roleCheck(allowedRoles), controller.markAttendance);

  return router;
}

module.exports = createAttendanceRouter();
module.exports.createAttendanceRouter = createAttendanceRouter;

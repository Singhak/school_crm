const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createFeeReportController } = require('./fee-report-controller');

function createFeeReportRouter(deps) {
  const router = express.Router();
  const controller = createFeeReportController(deps);
  const allowedRoles = ['admin', 'owner', 'principal', 'accountant'];

  router.get('/fees/report/summary', authCheck, roleCheck(allowedRoles), controller.getSummary);
  router.get('/fees/report/daily', authCheck, roleCheck(allowedRoles), controller.getDailyReport);
  router.get('/fees/report/class-wise', authCheck, roleCheck(allowedRoles), controller.getClassWiseReport);
  router.get('/fees/report/mode-wise', authCheck, roleCheck(allowedRoles), controller.getModeWiseReport);

  return router;
}

module.exports = createFeeReportRouter();
module.exports.createFeeReportRouter = createFeeReportRouter;

const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createFeeReminderController } = require('./fee-reminder-controller');

function createFeeReminderRouter(deps) {
  const router = express.Router();
  const controller = createFeeReminderController(deps);
  const allowedRoles = ['admin', 'owner', 'principal', 'accountant'];

  router.get('/fees/due', authCheck, roleCheck(allowedRoles), controller.getDueList);
  router.get('/fees/reminder/history', authCheck, roleCheck(allowedRoles), controller.getReminderHistory);
  router.post('/fees/reminder/bulk', authCheck, roleCheck(allowedRoles), controller.sendBulkReminders);
  router.post('/fees/reminder/:studentId', authCheck, roleCheck(allowedRoles), controller.sendReminderToStudent);

  return router;
}

module.exports = createFeeReminderRouter();
module.exports.createFeeReminderRouter = createFeeReminderRouter;

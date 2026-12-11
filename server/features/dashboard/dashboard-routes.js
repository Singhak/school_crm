const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createDashboardController } = require('./dashboard-controller');

const router = express.Router();
const controller = createDashboardController();
const schoolDashboardRoles = [
  'admin',
  'superadmin',
  'owner',
  'principal',
  'accountant',
  'receptionist',
  'teacher',
];

router.get('/summary', authCheck, roleCheck(schoolDashboardRoles), controller.getSummary);
router.get('/school', authCheck, roleCheck(schoolDashboardRoles), controller.getSummary);
router.get('/recent', authCheck, roleCheck(schoolDashboardRoles), controller.getRecent);
router.get('/charts', authCheck, roleCheck(schoolDashboardRoles), controller.getCharts);

module.exports = router;

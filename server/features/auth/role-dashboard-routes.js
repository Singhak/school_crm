const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { migrateRole } = require('./auth-controller');
const { createRoleDashboardController } = require('./role-dashboard-controller');

function createRoleDashboardRouter(deps) {
  const router = express.Router();
  const controller = createRoleDashboardController(deps);

  router.get('/owner/summary', authCheck, roleCheck(['owner', 'admin']), controller.getOwnerSummary);
  router.get(
    '/principal/summary',
    authCheck,
    roleCheck(['principal', 'admin']),
    controller.getPrincipalSummary
  );
  router.get(
    '/accountant/summary',
    authCheck,
    roleCheck(['accountant', 'admin']),
    controller.getAccountantSummary
  );
  router.get(
    '/receptionist/summary',
    authCheck,
    roleCheck(['receptionist', 'admin']),
    controller.getReceptionistSummary
  );
  router.post('/admin/migrate-role', authCheck, migrateRole);

  return router;
}

module.exports = createRoleDashboardRouter();
module.exports.createRoleDashboardRouter = createRoleDashboardRouter;

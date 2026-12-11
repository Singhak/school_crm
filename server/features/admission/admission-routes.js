const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createAdmissionController } = require('./admission-controller');

function createAdmissionRouter(deps) {
  const router = express.Router();
  const controller = createAdmissionController(deps);

  router.post(
    '/from-enquiry/:enquiryId',
    authCheck,
    roleCheck(['admin', 'owner', 'principal', 'receptionist']),
    controller.convertFromEnquiry
  );
  router.get('/:id/slip', authCheck, roleCheck(['admin', 'owner', 'principal', 'receptionist']), controller.getAdmissionSlip);
  router.get('/:id', authCheck, roleCheck(['admin', 'owner', 'principal', 'receptionist']), controller.getAdmissionById);

  return router;
}

module.exports = createAdmissionRouter();
module.exports.createAdmissionRouter = createAdmissionRouter;

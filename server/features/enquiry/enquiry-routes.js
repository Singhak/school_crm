const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createEnquiryController } = require('./enquiry-controller');

function createEnquiryRouter(deps) {
  const router = express.Router();
  const controller = createEnquiryController(deps);

  // Guardrail: Enquiry Add / Follow-up is Receptionist only (plus legacy admin)
  router.post('/', authCheck, roleCheck(['admin', 'receptionist']), controller.createEnquiry);
  router.get('/', authCheck, roleCheck(['admin', 'owner', 'principal', 'receptionist']), controller.listEnquiries);
  router.get('/:id', authCheck, roleCheck(['admin', 'owner', 'principal', 'receptionist']), controller.getEnquiryById);
  router.patch('/:id/followup', authCheck, roleCheck(['admin', 'receptionist']), controller.updateFollowup);

  return router;
}

module.exports = createEnquiryRouter();
module.exports.createEnquiryRouter = createEnquiryRouter;

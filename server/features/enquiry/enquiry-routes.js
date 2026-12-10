const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createEnquiryController } = require('./enquiry-controller');

function createEnquiryRouter(deps) {
  const router = express.Router();
  const controller = createEnquiryController(deps);

  // Guardrail: Enquiry sirf Admin / Principal kar payega
  router.post('/', authCheck, roleCheck(['admin', 'principal']), controller.createEnquiry);
  router.get('/', authCheck, roleCheck(['admin', 'principal']), controller.listEnquiries);
  router.get('/:id', authCheck, roleCheck(['admin', 'principal']), controller.getEnquiryById);
  router.patch('/:id/followup', authCheck, roleCheck(['admin', 'principal']), controller.updateFollowup);

  return router;
}

module.exports = createEnquiryRouter();
module.exports.createEnquiryRouter = createEnquiryRouter;

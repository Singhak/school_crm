const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createParentController } = require('./parent-controller');

function createParentRouter(deps) {
  const router = express.Router();
  const controller = createParentController(deps);

  router.get('/children', authCheck, roleCheck(['parent']), controller.listChildren);
  router.get('/child/:studentId/attendance', authCheck, roleCheck(['parent']), controller.getChildAttendance);
  router.get('/child/:studentId/fees', authCheck, roleCheck(['parent']), controller.getChildFees);
  router.get('/child/:studentId/homework', authCheck, roleCheck(['parent']), controller.getChildHomework);
  router.get('/child/:studentId/notices', authCheck, roleCheck(['parent']), controller.getChildNotices);
  router.get('/child/:studentId/results', authCheck, roleCheck(['parent']), controller.getChildResults);

  return router;
}

module.exports = createParentRouter();
module.exports.createParentRouter = createParentRouter;

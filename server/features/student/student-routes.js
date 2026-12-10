const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createStudentController } = require('./student-controller');

function createStudentRouter(deps) {
  const router = express.Router();
  const controller = createStudentController(deps);

  router.get('/', authCheck, roleCheck(['admin', 'principal']), controller.listStudents);

  return router;
}

module.exports = createStudentRouter();
module.exports.createStudentRouter = createStudentRouter;

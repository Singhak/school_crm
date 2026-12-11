const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createExamController } = require('./exam-controller');

function createExamRouter(deps) {
  const router = express.Router();
  const controller = createExamController(deps);
  const allowedRoles = ['admin', 'principal', 'teacher'];

  router.post('/', authCheck, roleCheck(allowedRoles), controller.createExam);
  router.get('/', authCheck, roleCheck(allowedRoles), controller.listExams);
  router.get('/:id/marks', authCheck, roleCheck(allowedRoles), controller.getExamMarks);
  router.post('/:id/marks', authCheck, roleCheck(allowedRoles), controller.saveExamMarks);
  router.get('/:id/result/class-wise', authCheck, roleCheck(allowedRoles), controller.getClassWiseResult);
  router.get('/:id/result', authCheck, roleCheck(allowedRoles), controller.getExamResult);
  router.get('/:id/report-card/:studentId', authCheck, roleCheck(allowedRoles), controller.getReportCard);
  router.get('/:id', authCheck, roleCheck(allowedRoles), controller.getExamById);
  router.put('/:id', authCheck, roleCheck(allowedRoles), controller.updateExam);

  return router;
}

module.exports = createExamRouter();
module.exports.createExamRouter = createExamRouter;

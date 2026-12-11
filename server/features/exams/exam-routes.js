const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createExamController } = require('./exam-controller');

function createExamRouter(deps) {
  const router = express.Router();
  const controller = createExamController(deps);
  const adminRoles = ['admin', 'principal'];
  const allowedRoles = ['admin', 'principal', 'teacher'];

  router.post('/', authCheck, roleCheck(adminRoles), controller.createExam);
  router.get('/', authCheck, roleCheck(allowedRoles), controller.listExams);
  router.post('/marks/correction', authCheck, roleCheck(adminRoles), controller.createMarksCorrection);
  router.get('/marks/ledger', authCheck, roleCheck(allowedRoles), controller.getMarksLedger);
  router.delete('/marks/:marksId', authCheck, roleCheck(allowedRoles), controller.blockMarksDelete);
  router.get('/:id/analysis', authCheck, roleCheck(allowedRoles), controller.getExamAnalysis);
  router.get('/:id/marks', authCheck, roleCheck(allowedRoles), controller.getExamMarks);
  router.post('/:id/marks', authCheck, roleCheck(allowedRoles), controller.saveExamMarks);
  router.delete('/:id/marks', authCheck, roleCheck(allowedRoles), controller.blockMarksDelete);
  router.delete('/:id/marks/:marksId', authCheck, roleCheck(allowedRoles), controller.blockMarksDelete);
  router.get('/:id/result/class-wise', authCheck, roleCheck(allowedRoles), controller.getClassWiseResult);
  router.get('/:id/result', authCheck, roleCheck(allowedRoles), controller.getExamResult);
  router.get('/:id/report-card/:studentId', authCheck, roleCheck(allowedRoles), controller.getReportCard);
  router.post('/:id/publish', authCheck, roleCheck(adminRoles), controller.publishExam);
  router.post('/:id/notify/bulk', authCheck, roleCheck(adminRoles), controller.bulkNotifyResult);
  router.post('/:id/notify/:studentId', authCheck, roleCheck(adminRoles), controller.notifyStudentResult);
  router.get('/:id/notify/history', authCheck, roleCheck(allowedRoles), controller.getResultNotifyHistory);
  router.get('/:id', authCheck, roleCheck(allowedRoles), controller.getExamById);
  router.put('/:id', authCheck, roleCheck(adminRoles), controller.updateExam);

  return router;
}

module.exports = createExamRouter();
module.exports.createExamRouter = createExamRouter;

const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createTeacherController } = require('./teacher-controller');
const { createTeacherAssignController } = require('./teacher-assign-controller');
const { createTeacherLeaveController } = require('./teacher-leave-controller');
const { createTeacherCorrectionController } = require('./teacher-correction-controller');

function createTeacherRouter(deps) {
  const router = express.Router();
  const controller = createTeacherController(deps);
  const assignController = createTeacherAssignController(deps);
  const leaveController = createTeacherLeaveController(deps);
  const correctionController = createTeacherCorrectionController(deps);

  router.get('/report/summary', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant']), correctionController.getReportSummary);
  router.get('/ledger', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'teacher']), correctionController.getLedger);
  router.post('/correction', authCheck, roleCheck(['admin', 'principal']), correctionController.createCorrection);
  router.get('/correction/history', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'teacher']), correctionController.getCorrectionHistory);

  router.post('/assign', authCheck, roleCheck(['admin', 'principal', 'timetablemanager']), assignController.createAssign);
  router.get('/assign', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'teacher', 'timetablemanager']), assignController.listAssigns);
  router.put('/assign/:id', authCheck, roleCheck(['admin', 'principal', 'timetablemanager']), assignController.updateAssign);
  router.delete('/assign/:id', authCheck, roleCheck(['admin', 'principal', 'timetablemanager']), assignController.deleteAssign);
  router.get('/timetable', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'teacher', 'timetablemanager']), assignController.getTimetable);

  router.post('/leave', authCheck, roleCheck(['admin', 'principal', 'teacher']), leaveController.applyTeacherLeave);
  router.get('/leave', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'teacher']), leaveController.getTeacherLeaves);
  router.put('/leave/:id/approve', authCheck, roleCheck(['admin', 'principal']), leaveController.approveTeacherLeave);
  router.put('/leave/:id/reject', authCheck, roleCheck(['admin', 'principal']), leaveController.rejectTeacherLeave);

  router.post('/', authCheck, roleCheck(['admin', 'owner', 'principal']), controller.createTeacher);
  router.get('/', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'timetablemanager']), controller.listTeachers);
  router.get('/:id', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'teacher']), controller.getTeacherById);
  router.put('/:id', authCheck, roleCheck(['admin', 'owner', 'principal']), controller.updateTeacher);
  router.delete('/', authCheck, roleCheck(['admin', 'owner', 'principal']), controller.blockDeleteTeacher);
  router.delete('/:id', authCheck, roleCheck(['admin', 'owner', 'principal']), controller.blockDeleteTeacher);

  return router;
}

module.exports = createTeacherRouter();
module.exports.createTeacherRouter = createTeacherRouter;

const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createTeacherController } = require('./teacher-controller');
const { createTeacherAssignController } = require('./teacher-assign-controller');
const { createTeacherAttendanceController } = require('./teacher-attendance-controller');

function createTeacherRouter(deps) {
  const router = express.Router();
  const controller = createTeacherController(deps);
  const assignController = createTeacherAssignController(deps);
  const attendanceController = createTeacherAttendanceController(deps);

  router.get('/attendance', authCheck, roleCheck(['admin', 'principal', 'accountant']), attendanceController.getTeacherAttendance);
  router.post('/attendance/mark', authCheck, roleCheck(['admin', 'principal']), attendanceController.markTeacherAttendance);

  router.post('/assign', authCheck, roleCheck(['admin', 'principal']), assignController.createAssign);
  router.get('/assign', authCheck, roleCheck(['admin', 'principal', 'accountant']), assignController.listAssigns);
  router.delete('/assign/:id', authCheck, roleCheck(['admin', 'principal']), assignController.deleteAssign);
  router.get('/timetable', authCheck, roleCheck(['admin', 'principal', 'accountant']), assignController.getTimetable);

  router.post('/', authCheck, roleCheck(['admin', 'principal']), controller.createTeacher);
  router.get('/', authCheck, roleCheck(['admin', 'principal', 'accountant']), controller.listTeachers);
  router.get('/:id', authCheck, roleCheck(['admin', 'principal', 'accountant']), controller.getTeacherById);
  router.put('/:id', authCheck, roleCheck(['admin', 'principal']), controller.updateTeacher);
  router.delete('/', authCheck, roleCheck(['admin', 'principal']), controller.blockDeleteTeacher);
  router.delete('/:id', authCheck, roleCheck(['admin', 'principal']), controller.blockDeleteTeacher);

  return router;
}

module.exports = createTeacherRouter();
module.exports.createTeacherRouter = createTeacherRouter;

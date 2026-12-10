const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createTeacherController } = require('./teacher-controller');

function createTeacherRouter(deps) {
  const router = express.Router();
  const controller = createTeacherController(deps);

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

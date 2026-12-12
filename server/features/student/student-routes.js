const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createStudentController } = require('./student-controller');

function createStudentRouter(deps) {
  const router = express.Router();
  const controller = createStudentController(deps);
  const manageRoles = ['admin', 'owner', 'principal', 'schooladmin'];

  router.post('/', authCheck, roleCheck(manageRoles), controller.createStudent);
  router.post('/bulk', authCheck, roleCheck(manageRoles), controller.bulkCreateStudents);
  router.get('/', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'receptionist', 'teacher']), controller.listStudents);
  router.get('/:id', authCheck, roleCheck(['admin', 'owner', 'principal', 'accountant', 'receptionist', 'teacher']), controller.getStudentById);
  router.put('/:id', authCheck, roleCheck(['admin', 'principal']), controller.updateStudent);

  return router;
}

module.exports = createStudentRouter();
module.exports.createStudentRouter = createStudentRouter;

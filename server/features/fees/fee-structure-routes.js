const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createFeeStructureController } = require('./fee-structure-controller');

function createFeeStructureRouter(deps) {
  const router = express.Router();
  const controller = createFeeStructureController(deps);
  const viewRoles = ['admin', 'owner', 'principal', 'accountant'];
  const editRoles = ['admin', 'owner', 'accountant'];

  router.post('/', authCheck, roleCheck(editRoles), controller.createFeeStructure);
  router.get('/', authCheck, roleCheck(viewRoles), controller.listFeeStructures);
  router.get('/:id', authCheck, roleCheck(viewRoles), controller.getFeeStructureById);
  router.put('/:id', authCheck, roleCheck(editRoles), controller.updateFeeStructure);

  return router;
}

module.exports = createFeeStructureRouter();
module.exports.createFeeStructureRouter = createFeeStructureRouter;

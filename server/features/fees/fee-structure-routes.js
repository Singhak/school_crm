const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createFeeStructureController } = require('./fee-structure-controller');

function createFeeStructureRouter(deps) {
  const router = express.Router();
  const controller = createFeeStructureController(deps);
  const allowedRoles = ['admin', 'principal', 'accountant'];

  router.post('/', authCheck, roleCheck(allowedRoles), controller.createFeeStructure);
  router.get('/', authCheck, roleCheck(allowedRoles), controller.listFeeStructures);
  router.get('/:id', authCheck, roleCheck(allowedRoles), controller.getFeeStructureById);
  router.put('/:id', authCheck, roleCheck(allowedRoles), controller.updateFeeStructure);

  return router;
}

module.exports = createFeeStructureRouter();
module.exports.createFeeStructureRouter = createFeeStructureRouter;

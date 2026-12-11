const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createFeePaymentController } = require('./fee-payment-controller');

function createFeePaymentRouter(deps) {
  const router = express.Router();
  const controller = createFeePaymentController(deps);
  const viewRoles = ['admin', 'owner', 'principal', 'accountant'];
  const collectRoles = ['admin', 'accountant'];
  const correctionRoles = ['admin', 'owner', 'accountant'];

  router.get('/students/:id/fees', authCheck, roleCheck(viewRoles), controller.getStudentFees);
  router.get('/students/:id/fees/ledger', authCheck, roleCheck(viewRoles), controller.getStudentFeeLedger);
  router.post('/fees/collect', authCheck, roleCheck(collectRoles), controller.collectFee);
  router.get('/fees/receipt/:id', authCheck, roleCheck(viewRoles), controller.getReceiptById);
  router.get('/fees/payments', authCheck, roleCheck(viewRoles), controller.listPayments);
  router.get('/fees/all', authCheck, roleCheck(viewRoles), controller.listPayments);
  router.post('/fees/correction', authCheck, roleCheck(correctionRoles), controller.createCorrection);
  router.get('/fees/correction/history', authCheck, roleCheck(viewRoles), controller.getCorrectionHistory);
  router.delete('/fees/payments/:id', authCheck, roleCheck(correctionRoles), controller.blockDeletePayment);
  router.delete('/fees/payment/:id', authCheck, roleCheck(correctionRoles), controller.blockDeletePayment);
  router.delete('/fees/receipt/:id', authCheck, roleCheck(correctionRoles), controller.blockDeletePayment);

  return router;
}

module.exports = createFeePaymentRouter();
module.exports.createFeePaymentRouter = createFeePaymentRouter;

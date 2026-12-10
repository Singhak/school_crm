const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createFeePaymentController } = require('./fee-payment-controller');

function createFeePaymentRouter(deps) {
  const router = express.Router();
  const controller = createFeePaymentController(deps);
  const allowedRoles = ['admin', 'principal', 'accountant'];

  router.get('/students/:id/fees', authCheck, roleCheck(allowedRoles), controller.getStudentFees);
  router.get('/students/:id/fees/ledger', authCheck, roleCheck(allowedRoles), controller.getStudentFeeLedger);
  router.post('/fees/collect', authCheck, roleCheck(allowedRoles), controller.collectFee);
  router.get('/fees/receipt/:id', authCheck, roleCheck(allowedRoles), controller.getReceiptById);
  router.get('/fees/payments', authCheck, roleCheck(allowedRoles), controller.listPayments);
  router.post('/fees/correction', authCheck, roleCheck(allowedRoles), controller.createCorrection);
  router.get('/fees/correction/history', authCheck, roleCheck(allowedRoles), controller.getCorrectionHistory);
  router.delete('/fees/payments/:id', authCheck, roleCheck(allowedRoles), controller.blockDeletePayment);
  router.delete('/fees/payment/:id', authCheck, roleCheck(allowedRoles), controller.blockDeletePayment);
  router.delete('/fees/receipt/:id', authCheck, roleCheck(allowedRoles), controller.blockDeletePayment);

  return router;
}

module.exports = createFeePaymentRouter();
module.exports.createFeePaymentRouter = createFeePaymentRouter;

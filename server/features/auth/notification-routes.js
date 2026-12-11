const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createNotificationController } = require('./notification-controller');

const staffSendRoles = ['admin', 'schooladmin', 'owner', 'principal', 'accountant', 'receptionist', 'teacher'];

function createNotificationRouter(deps) {
  const router = express.Router();
  const controller = createNotificationController(deps);

  router.use(authCheck);
  router.get('/', controller.getNotifications);
  router.post('/mark-read', controller.markRead);
  router.post('/send', roleCheck(staffSendRoles), controller.sendNotification);
  router.post('/whatsapp', roleCheck(staffSendRoles), controller.sendWhatsApp);
  router.post('/fcm-token', controller.saveFcmToken);

  return router;
}

module.exports = createNotificationRouter();
module.exports.createNotificationRouter = createNotificationRouter;

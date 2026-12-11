const express = require('express');
const jwt = require('jsonwebtoken');
const { createNotificationController } = require('./notification-controller');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();

  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
  if (!token) return next();

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Your session has expired. Please log in again.',
      error: { code: 'INVALID_TOKEN', message: 'Your session has expired. Please log in again.' },
    });
  }
}

function createNotificationRouter(deps) {
  const router = express.Router();
  const controller = createNotificationController(deps);

  router.get('/', optionalAuth, controller.getNotifications);
  router.post('/mark-read', optionalAuth, controller.markRead);
  router.post('/send', optionalAuth, controller.sendNotification);
  router.post('/whatsapp', optionalAuth, controller.sendWhatsApp);
  router.post('/fcm-token', optionalAuth, controller.saveFcmToken);

  return router;
}

module.exports = createNotificationRouter();
module.exports.createNotificationRouter = createNotificationRouter;

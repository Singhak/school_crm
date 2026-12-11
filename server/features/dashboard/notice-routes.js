const express = require('express');
const { optionalAuth } = require('../../middlewares/auth');
const { createNoticeController } = require('./notice-controller');
const { createCorrectionNotifyController } = require('./correction-notify-controller');

const router = express.Router();
const controller = createNoticeController();
const correctionController = createCorrectionNotifyController();

router.use(optionalAuth);

router.post('/correction', correctionController.correctNotice);
router.get('/correction/history', correctionController.getCorrectionHistory);
router.get('/notify/history', correctionController.getNotificationHistory);
router.get('/notify/students', correctionController.getNotifyStudents);
router.post('/:id/notify', correctionController.notifyNotice);

router.post('/', controller.createNotice);
router.get('/', controller.listNotices);
router.get('/:id', controller.getNoticeById);
router.put('/:id', controller.updateNotice);
router.delete('/:id', controller.deleteNoticeBlocked);

module.exports = router;

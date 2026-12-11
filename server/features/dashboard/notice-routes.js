const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createNoticeController } = require('./notice-controller');
const { createCorrectionNotifyController } = require('./correction-notify-controller');

const router = express.Router();
const controller = createNoticeController();
const correctionController = createCorrectionNotifyController();

const viewRoles = ['admin', 'owner', 'principal', 'teacher', 'receptionist', 'accountant', 'parent'];
const manageRoles = ['admin', 'owner', 'principal', 'teacher', 'receptionist'];

router.use(authCheck);

router.post('/correction', roleCheck(manageRoles), correctionController.correctNotice);
router.get('/correction/history', roleCheck(viewRoles), correctionController.getCorrectionHistory);
router.get('/notify/history', roleCheck(manageRoles), correctionController.getNotificationHistory);
router.get('/notify/students', roleCheck(manageRoles), correctionController.getNotifyStudents);
router.post('/:id/notify', roleCheck(manageRoles), correctionController.notifyNotice);

router.post('/', roleCheck(manageRoles), controller.createNotice);
router.get('/', roleCheck(viewRoles), controller.listNotices);
router.get('/:id', roleCheck(viewRoles), controller.getNoticeById);
router.put('/:id', roleCheck(manageRoles), controller.updateNotice);
router.delete('/:id', roleCheck(manageRoles), controller.deleteNoticeBlocked);

module.exports = router;

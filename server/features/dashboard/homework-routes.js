const express = require('express');
const { authCheck, roleCheck } = require('../../middlewares/auth');
const { createHomeworkController } = require('./homework-controller');
const { createHomeworkSubmissionController } = require('./homework-submission-controller');
const { createCorrectionNotifyController } = require('./correction-notify-controller');

const router = express.Router();
const controller = createHomeworkController();
const submissionController = createHomeworkSubmissionController();
const correctionController = createCorrectionNotifyController();

const viewRoles = ['admin', 'owner', 'principal', 'teacher', 'parent'];
const staffRoles = ['admin', 'principal', 'teacher'];
const submitRoles = ['admin', 'principal', 'teacher', 'parent'];

router.use(authCheck);

router.post('/correction', roleCheck(staffRoles), correctionController.correctHomework);
router.get('/correction/history', roleCheck(viewRoles), correctionController.getCorrectionHistory);
router.get('/notify/history', roleCheck(staffRoles), correctionController.getNotificationHistory);
router.get('/notify/students', roleCheck(staffRoles), correctionController.getNotifyStudents);
router.post('/:id/notify', roleCheck(staffRoles), correctionController.notifyHomework);

router.put('/submission/:id/check', roleCheck(staffRoles), submissionController.checkSubmission);
router.put('/submission/:id', roleCheck(submitRoles), submissionController.editSubmissionBlocked);
router.patch('/submission/:id', roleCheck(submitRoles), submissionController.editSubmissionBlocked);

router.post('/:id/submit', roleCheck(submitRoles), submissionController.submitHomework);
router.put('/:id/submit', roleCheck(submitRoles), submissionController.editSubmissionBlocked);
router.get('/:id/submissions', roleCheck(staffRoles), submissionController.listSubmissions);

router.post('/', roleCheck(staffRoles), controller.createHomework);
router.get('/', roleCheck(viewRoles), controller.listHomework);
router.get('/:id', roleCheck(viewRoles), controller.getHomeworkById);
router.put('/:id', roleCheck(staffRoles), controller.updateHomework);
router.delete('/:id', roleCheck(staffRoles), controller.deleteHomeworkBlocked);

module.exports = router;

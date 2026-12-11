const express = require('express');
const { optionalAuth } = require('../../middlewares/auth');
const { createHomeworkController } = require('./homework-controller');
const { createHomeworkSubmissionController } = require('./homework-submission-controller');
const { createCorrectionNotifyController } = require('./correction-notify-controller');

const router = express.Router();
const controller = createHomeworkController();
const submissionController = createHomeworkSubmissionController();
const correctionController = createCorrectionNotifyController();

router.use(optionalAuth);

router.post('/correction', correctionController.correctHomework);
router.get('/correction/history', correctionController.getCorrectionHistory);
router.get('/notify/history', correctionController.getNotificationHistory);
router.get('/notify/students', correctionController.getNotifyStudents);
router.post('/:id/notify', correctionController.notifyHomework);

router.put('/submission/:id/check', submissionController.checkSubmission);
router.put('/submission/:id', submissionController.editSubmissionBlocked);
router.patch('/submission/:id', submissionController.editSubmissionBlocked);

router.post('/:id/submit', submissionController.submitHomework);
router.put('/:id/submit', submissionController.editSubmissionBlocked);
router.get('/:id/submissions', submissionController.listSubmissions);

router.post('/', controller.createHomework);
router.get('/', controller.listHomework);
router.get('/:id', controller.getHomeworkById);
router.put('/:id', controller.updateHomework);
router.delete('/:id', controller.deleteHomeworkBlocked);

module.exports = router;

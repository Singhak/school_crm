const express = require('express');
const { createHomeworkController } = require('./homework-controller');
const { createHomeworkSubmissionController } = require('./homework-submission-controller');

const router = express.Router();
const controller = createHomeworkController();
const submissionController = createHomeworkSubmissionController();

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

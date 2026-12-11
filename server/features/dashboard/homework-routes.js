const express = require('express');
const { createHomeworkController } = require('./homework-controller');

const router = express.Router();
const controller = createHomeworkController();

router.post('/', controller.createHomework);
router.get('/', controller.listHomework);
router.get('/:id', controller.getHomeworkById);
router.put('/:id', controller.updateHomework);
router.delete('/:id', controller.deleteHomeworkBlocked);

module.exports = router;

const express = require('express');
const { createNoticeController } = require('./notice-controller');

const router = express.Router();
const controller = createNoticeController();

router.post('/', controller.createNotice);
router.get('/', controller.listNotices);
router.get('/:id', controller.getNoticeById);
router.put('/:id', controller.updateNotice);
router.delete('/:id', controller.deleteNoticeBlocked);

module.exports = router;

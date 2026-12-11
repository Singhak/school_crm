const express = require('express');
const { createDashboardController } = require('./dashboard-controller');

const router = express.Router();
const controller = createDashboardController();

router.get('/summary', controller.getSummary);
router.get('/recent', controller.getRecent);
router.get('/charts', controller.getCharts);

module.exports = router;

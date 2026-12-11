const express = require('express');
const {
  getOnboarding,
  sendOnboardingOtp,
  verifyOnboardingOtp,
  saveStep1,
  saveStep2,
  saveStep3,
  saveStep4,
  getProgress,
} = require('./onboarding-controller');

const router = express.Router();

router.get('/', getOnboarding);
router.post('/send-otp', sendOnboardingOtp);
router.post('/verify-otp', verifyOnboardingOtp);
router.post('/step1', saveStep1);
router.post('/step2', saveStep2);
router.post('/step3', saveStep3);
router.post('/step4', saveStep4);
router.get('/progress', getProgress);

module.exports = router;

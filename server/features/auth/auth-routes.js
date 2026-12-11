const express = require('express');
const { login, sendOtp, verifyOtp, logout } = require('./auth-controller');

const router = express.Router();

router.post('/login', login);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/logout', logout);
router.post('/signup', (_req, res) =>
  res.status(403).json({
    success: false,
    message: 'Sign up is not available. Please book a demo.',
    error: {
      code: 'SIGNUP_DISABLED',
      message: 'Sign up is not available. Please book a demo.',
    },
  })
);

module.exports = router;

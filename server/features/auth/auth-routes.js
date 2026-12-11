const express = require('express');
const { authCheck } = require('../../middlewares/auth');
const {
  login,
  demoLogin,
  demoStatus,
  demoSwitchRole,
  sendOtp,
  verifyOtp,
  googleLogin,
  firebaseVerify,
  refreshAccessToken,
  getMe,
  getSession,
  logout,
  getCreatableRoles,
  migrateRole,
} = require('./auth-controller');

const router = express.Router();

router.post('/login', login);
router.get('/demo-status', demoStatus);
router.post('/demo-login', demoLogin);
router.post('/demo-switch-role', authCheck, demoSwitchRole);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/google', googleLogin);
router.post('/firebase-verify', firebaseVerify);
router.post('/refresh', refreshAccessToken);
router.get('/me', authCheck, getMe);
router.get('/session', authCheck, getSession);
router.get('/roles', authCheck, getCreatableRoles);
router.post('/migrate-role', authCheck, migrateRole);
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

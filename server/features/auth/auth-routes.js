const express = require('express');
const { login } = require('./auth-controller');

const router = express.Router();

router.post('/login', login);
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

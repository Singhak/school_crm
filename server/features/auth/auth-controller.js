const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';

const DEMO_USER = {
  id: 'demo-admin-1',
  name: 'Admin',
  email: process.env.DEMO_ADMIN_EMAIL || 'admin@school.com',
  mobile: process.env.DEMO_ADMIN_MOBILE || '9999999999',
  password: process.env.DEMO_ADMIN_PASSWORD || 'admin123',
  role: 'admin',
};

function login(req, res) {
  const { email, mobile, password } = req.body || {};
  const identifier = String(email || mobile || '').trim().toLowerCase();
  const pwd = String(password || '');

  if (!identifier || !pwd) {
    return res.status(400).json({
      success: false,
      message: 'Email or mobile number and password are required.',
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Email or mobile number and password are required.',
      },
    });
  }

  const matchesIdentifier =
    identifier === DEMO_USER.email.toLowerCase() || identifier === DEMO_USER.mobile;

  if (!matchesIdentifier || pwd !== DEMO_USER.password) {
    return res.status(401).json({
      success: false,
      message: 'Invalid login credentials.',
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid login credentials.',
      },
    });
  }

  const token = jwt.sign(
    {
      id: DEMO_USER.id,
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      role: DEMO_USER.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  return res.json({
    success: true,
    message: 'Login successful.',
    data: {
      token,
      user: {
        id: DEMO_USER.id,
        name: DEMO_USER.name,
        email: DEMO_USER.email,
        mobile: DEMO_USER.mobile,
        role: DEMO_USER.role,
      },
    },
  });
}

module.exports = { login, DEMO_USER };

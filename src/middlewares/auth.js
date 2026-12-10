// Auth Middleware - Day 1 Skeleton
// Har API par Role Check hoga, sirf UI par nahi. Ye Guardrail hai.
// Feature Branch me isko use karna hai, dobara nahi banana hai.
function authCheck(req, res, next) {
  // Day 1 me sirf skeleton hai, JWT check Feature Branch ke saath poora hoga.
  // Agar token nahi hai to 401 do.
  const token = req.headers.authorization;
  if (!token) {
    return res.status(401).json({ success: false, error: { code: 'NO_TOKEN', message: 'Login chahiye' } });
  }
  next();
}

function roleCheck(allowedRoles) {
  return (req, res, next) => {
    // req.user.role check hoga yahan
    // Agar role allowed nahi hai to 403 do.
    next();
  };
}

module.exports = { authCheck, roleCheck };

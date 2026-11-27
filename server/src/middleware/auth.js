/*
 * Authentication and role-based access control (RBAC).
 *
 *   router.get('/me', protect, handler)                    -> any logged-in user
 *   router.get('/admin', protect, authorize('admin'), ...)  -> admins only
 */
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/token');

async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) return next(new ApiError(401, 'Please log in to continue'));

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Your session has expired. Please log in again' : 'Invalid login session. Please log in again';
    return next(new ApiError(401, message));
  }

  const user = await User.findById(payload.sub).select('+passwordChangedAt');
  if (!user) return next(new ApiError(401, 'This account no longer exists'));
  if (!user.isActive) return next(new ApiError(403, 'This account has been deactivated. Contact the administrator'));
  if (user.changedPasswordAfter(payload.iat)) {
    return next(new ApiError(401, 'Password was changed recently. Please log in again'));
  }

  req.user = user; // available to every following handler
  next();
}

/**
 * For public pages that show extra information to logged-in users
 * (e.g. lesson completed ticks). Never blocks the request: an invalid or
 * missing token simply means "guest".
 */
async function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return next();
  try {
    const payload = verifyToken(header.slice(7).trim());
    const user = await User.findById(payload.sub).select('+passwordChangedAt');
    if (user && user.isActive && !user.changedPasswordAfter(payload.iat)) req.user = user;
  } catch {
    // ignore — treat as guest
  }
  next();
}

/** Allow only the listed roles. Must be used after protect. */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    next();
  };
}

module.exports = { protect, optionalAuth, authorize };

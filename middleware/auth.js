const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');

const authenticate = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;
  const [scheme, token] = authorization ? authorization.split(' ') : [];

  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Authentication token is required');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new AppError(401, 'Invalid or expired authentication token');
  }

  const user = await User.findById(payload.sub).select('_id email role');
  if (!user) {
    throw new AppError(401, 'Authentication user no longer exists');
  }

  req.user = {
    id: user.id,
    email: user.email,
    role: user.role
  };
  next();
});

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return next(new AppError(403, 'Admin access is required'));
  }

  return next();
}

module.exports = { authenticate, requireAdmin };

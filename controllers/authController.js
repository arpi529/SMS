const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { matchedData } = require('express-validator');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const canRegisterAdmin = require('../utils/registrationPolicy');

const register = asyncHandler(async (req, res) => {
  const { email, password, role = 'student' } = matchedData(req);
  const normalizedEmail = email.toLowerCase();

  if (role === 'admin' && !canRegisterAdmin()) {
    throw new AppError(403, 'Admin accounts must be provisioned by an administrator');
  }

  if (await User.exists({ email: normalizedEmail })) {
    throw new AppError(409, 'Email already exists');
  }

  const user = await User.create({ email: normalizedEmail, password, role });
  return sendSuccess(res, 201, 'User registered successfully', {
    id: user.id,
    email: user.email,
    role: user.role
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = matchedData(req);
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  return sendSuccess(res, 200, 'Login successful', {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role
    }
  });
});

module.exports = { register, login };

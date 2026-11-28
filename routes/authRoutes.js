const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const validateRequest = require('../middleware/validate');

const router = express.Router();

const emailValidator = body('email')
  .isEmail().withMessage('A valid email is required')
  .trim()
  .toLowerCase();

router.post(
  '/register',
  [
    emailValidator,
    body('password').isString().isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('role').optional().isIn(['admin', 'student']).withMessage('Role must be admin or student')
  ],
  validateRequest,
  authController.register
);

router.post(
  '/login',
  [
    emailValidator,
    body('password').isString().notEmpty().withMessage('Password is required')
  ],
  validateRequest,
  authController.login
);

module.exports = router;

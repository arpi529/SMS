const express = require('express');
const { body, param, query } = require('express-validator');
const studentController = require('../controllers/studentController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');

const router = express.Router();
const studentFields = [
  body('name').isString().trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('A valid email is required').trim().toLowerCase(),
  body('age').isInt({ min: 1 }).withMessage('Age must be a positive integer').toInt(),
  body('marks').isFloat({ min: 0, max: 100 }).withMessage('Marks must be between 0 and 100').toFloat(),
  body('city').isString().trim().notEmpty().withMessage('City is required'),
  body('department').isString().trim().notEmpty().withMessage('Department is required')
];

const idValidator = param('id')
  .matches(/^[a-f\d]{24}$/i)
  .withMessage('Invalid student identifier');

router.use(authenticate);

router.post(
  '/',
  requireAdmin,
  studentFields,
  validateRequest,
  studentController.createStudent
);

router.get(
  '/',
  [
    query('city').optional().isString().trim(),
    query('department').optional().isString().trim(),
    query('minMarks').optional().isFloat({ min: 0, max: 100 }).toFloat(),
    query('minAge').optional().isInt({ min: 1 }).toInt(),
    query('maxAge').optional().isInt({ min: 1 }).toInt(),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('sort').optional().isIn(['marks', 'createdAt']).withMessage('Sort must be marks or createdAt'),
    query('order').optional().isIn(['asc', 'desc']).withMessage('Order must be asc or desc')
  ],
  validateRequest,
  studentController.listStudents
);

router.get('/:id', idValidator, validateRequest, studentController.getStudent);
router.put(
  '/:id',
  requireAdmin,
  idValidator,
  body('name').optional().isString().trim().notEmpty(),
  body('email').optional().isEmail().withMessage('A valid email is required').trim().toLowerCase(),
  body('age').optional().isInt({ min: 1 }).withMessage('Age must be a positive integer').toInt(),
  body('marks').optional().isFloat({ min: 0, max: 100 }).withMessage('Marks must be between 0 and 100').toFloat(),
  body('city').optional().isString().trim().notEmpty(),
  body('department').optional().isString().trim().notEmpty(),
  validateRequest,
  studentController.updateStudent
);
router.delete('/:id', requireAdmin, idValidator, validateRequest, studentController.deleteStudent);

module.exports = router;

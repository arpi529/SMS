const mongoose = require('mongoose');
const { matchedData } = require('express-validator');
const Student = require('../models/Student');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const createStudent = asyncHandler(async (req, res) => {
  const student = await Student.create(matchedData(req, { locations: ['body'] }));
  return sendSuccess(res, 201, 'Student created successfully', student);
});

const listStudents = asyncHandler(async (req, res) => {
  const query = matchedData(req, { locations: ['query'] });
  const filter = {};

  if (query.city) filter.city = new RegExp(`^${escapeRegex(query.city)}$`, 'i');
  if (query.department) filter.department = new RegExp(`^${escapeRegex(query.department)}$`, 'i');
  // The API defines minMarks as strictly greater than the supplied value.
  if (query.minMarks !== undefined) filter.marks = { $gt: Number(query.minMarks) };
  if (query.minAge !== undefined || query.maxAge !== undefined) {
    filter.age = {};
    if (query.minAge !== undefined) filter.age.$gte = Number(query.minAge);
    if (query.maxAge !== undefined) filter.age.$lte = Number(query.maxAge);
  }

  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const order = query.order === 'asc' ? 1 : -1;
  const sort = query.sort === 'marks' ? { marks: order, _id: 1 } : { createdAt: order, _id: 1 };
  const [students, total] = await Promise.all([
    Student.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Student.countDocuments(filter)
  ]);

  return sendSuccess(res, 200, 'Students retrieved successfully', {
    students,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

const getStudent = asyncHandler(async (req, res) => {
  const student = await findStudent(req.params.id);
  return sendSuccess(res, 200, 'Student retrieved successfully', student);
});

const updateStudent = asyncHandler(async (req, res) => {
  const updates = matchedData(req, { locations: ['body'] });
  if (Object.keys(updates).length === 0) {
    throw new AppError(400, 'At least one student field must be provided');
  }

  const student = await Student.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true
  });

  if (!student) {
    throw new AppError(404, 'Student not found');
  }

  return sendSuccess(res, 200, 'Student updated successfully', student);
});

const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) {
    throw new AppError(404, 'Student not found');
  }

  return sendSuccess(res, 200, 'Student deleted successfully', student);
});

async function findStudent(id) {
  if (!mongoose.isValidObjectId(id) || !/^[a-f\d]{24}$/i.test(id)) {
    throw new AppError(400, 'Invalid student identifier');
  }

  const student = await Student.findById(id);
  if (!student) {
    throw new AppError(404, 'Student not found');
  }
  return student;
}

function escapeRegex(value) {
  // Treat filter values as literal text, not user-supplied regular expressions.
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  createStudent,
  listStudents,
  getStudent,
  updateStudent,
  deleteStudent
};

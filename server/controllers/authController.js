const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');
const { COLLEGE_EMAIL_DOMAIN, isCollegeEmail } = require('../utils/email');

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  rollNumber: user.rollNumber,
  department: user.department,
  phone: user.phone,
  ratingAverage: user.ratingAverage,
  ratingCount: user.ratingCount,
  tasksCompleted: user.tasksCompleted,
  totalPoints: user.totalPoints,
  createdAt: user.createdAt,
});

// @desc    Register a new student account
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password, rollNumber, department, phone } = req.body;

    if (!name || !email || !password || !rollNumber || !department || !phone) {
      return next(
        new AppError('Please provide name, email, password, rollNumber, department, and phone.', 400)
      );
    }

    if (!isCollegeEmail(email)) {
      return next(
        new AppError(`Use your @${COLLEGE_EMAIL_DOMAIN} college email address to register.`, 400)
      );
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return next(new AppError('An account with this college email already exists.', 400));
    }

    const user = await User.create({
      name,
      email,
      password,
      rollNumber,
      department,
      phone,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login student account
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Please provide both email and password.', 400));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get currently logged-in student
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: formatUserResponse(req.user),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe };

const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');
const { AppError } = require('../middleware/errorMiddleware');

// @desc    Get monthly best helper leaderboard
// @route   GET /api/users/leaderboard
// @access  Private
const getLeaderboard = async (req, res, next) => {
  try {
    const helpers = await User.find({})
      .select('name rollNumber department ratingAverage ratingCount tasksCompleted monthlyPoints')
      .sort({ monthlyPoints: -1, ratingAverage: -1, tasksCompleted: -1 })
      .limit(25);

    res.status(200).json({
      success: true,
      count: helpers.length,
      leaderboard: helpers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get public helper profile and completed tasks summary
// @route   GET /api/users/:id
// @access  Private
const getUserProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid user ID format.', 400));
    }

    const user = await User.findById(id).select(
      'name rollNumber department ratingAverage ratingCount tasksCompleted monthlyPoints createdAt'
    );

    if (!user) {
      return next(new AppError('Student profile not found.', 404));
    }

    const completedTasks = await Task.find({
      assignedHelperId: id,
      status: 'COMPLETED',
    })
      .select('title category reward rewardPoints ratingGiven completedAt posterId')
      .populate('posterId', 'name rollNumber department')
      .sort({ completedAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      user,
      completedTasks,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getLeaderboard, getUserProfile };

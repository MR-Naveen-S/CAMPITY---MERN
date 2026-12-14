const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');
const { AppError } = require('../middleware/errorMiddleware');

// @desc    Get monthly best helper leaderboard
// @route   GET /api/users/leaderboard
// @access  Private
const getLeaderboard = async (req, res, next) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const helpers = await Task.aggregate([
      {
        $match: {
          status: 'COMPLETED',
          completedAt: { $gte: monthStart, $lt: nextMonthStart },
          assignedHelperId: { $ne: null },
        },
      },
      {
        $group: {
          _id: '$assignedHelperId',
          monthlyPoints: { $sum: { $ifNull: ['$rewardPoints', 10] } },
          monthlyTasksCompleted: { $sum: 1 },
        },
      },
      { $sort: { monthlyPoints: -1, monthlyTasksCompleted: -1 } },
      { $limit: 25 },
      {
        $lookup: {
          from: User.collection.name,
          localField: '_id',
          foreignField: '_id',
          as: 'helper',
        },
      },
      { $unwind: '$helper' },
      {
        $project: {
          _id: '$helper._id',
          name: '$helper.name',
          rollNumber: '$helper.rollNumber',
          department: '$helper.department',
          ratingAverage: '$helper.ratingAverage',
          ratingCount: '$helper.ratingCount',
          tasksCompleted: '$helper.tasksCompleted',
          monthlyPoints: 1,
          monthlyTasksCompleted: 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      count: helpers.length,
      month: monthStart.toISOString().slice(0, 7),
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
      'name rollNumber department ratingAverage ratingCount tasksCompleted totalPoints createdAt'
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

const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');
const { sanitizeAppliedTaskContacts } = require('../utils/taskPrivacy');

const PUBLIC_USER_FIELDS = 'name rollNumber department ratingAverage ratingCount tasksCompleted totalPoints';
const CONTACT_USER_FIELDS = `${PUBLIC_USER_FIELDS} email phone`;

const emitTaskEvent = (req, event, payload) => {
  const io = req.app.get('io');
  if (io) {
    io.emit(event, payload);
  }
};

// @desc    Get campus feed tasks (defaults to OPEN) with search and category filtering
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { search, category, status } = req.query;
    const query = {};

    query.status = status && status !== 'ALL' ? status : 'OPEN';

    if (category && category !== 'All') {
      query.category = category;
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { title: regex },
        { description: regex },
        { pickupLocation: regex },
        { dropoffLocation: regex },
      ];
    }

    const tasks = await Task.find(query)
      .populate('posterId', PUBLIC_USER_FIELDS)
      .populate('applicants.helperId', PUBLIC_USER_FIELDS)
      .populate('assignedHelperId', PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new campus task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      reward,
      rewardPoints,
      deadline,
      category,
      pickupLocation,
      dropoffLocation,
    } = req.body;

    if (!title || !description || !reward || !deadline || !category || !dropoffLocation) {
      return next(
        new AppError(
          'Please provide title, description, reward, deadline, category, and dropoffLocation.',
          400
        )
      );
    }

    const parsedDeadline = new Date(deadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      return next(new AppError('Please provide a valid deadline date and time.', 400));
    }

    const task = await Task.create({
      title,
      description,
      reward,
      rewardPoints:
        rewardPoints !== undefined && rewardPoints !== '' ? Number(rewardPoints) : 10,
      deadline: parsedDeadline,
      category,
      pickupLocation: pickupLocation || '',
      dropoffLocation,
      posterId: req.user._id,
      status: 'OPEN',
    });

    const populatedTask = await Task.findById(task._id).populate('posterId', PUBLIC_USER_FIELDS);

    emitTaskEvent(req, 'task:updated', { type: 'created', taskId: task._id });

    res.status(201).json({
      success: true,
      task: populatedTask,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get tasks posted by user and tasks applied/assigned to user
// @route   GET /api/tasks/my-tasks
// @access  Private
const getMyTasks = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const postedTasks = await Task.find({ posterId: userId })
      .populate('posterId', CONTACT_USER_FIELDS)
      .populate('applicants.helperId', PUBLIC_USER_FIELDS)
      .populate('assignedHelperId', CONTACT_USER_FIELDS)
      .sort({ createdAt: -1 });

    const rawAppliedTasks = await Task.find({
      $or: [{ assignedHelperId: userId }, { 'applicants.helperId': userId }],
    })
      .populate('posterId', CONTACT_USER_FIELDS)
      .populate('assignedHelperId', CONTACT_USER_FIELDS)
      .sort({ createdAt: -1 });

    // Only reveal Poster's email & phone if this user is the approved assignedHelperId
    const appliedTasks = rawAppliedTasks.map((task) =>
      sanitizeAppliedTaskContacts(task, userId)
    );

    res.status(200).json({
      success: true,
      postedTasks,
      appliedTasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Helper applies to help with a task
// @route   POST /api/tasks/:id/apply
// @access  Private
const applyToTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid task ID format.', 400));
    }

    const task = await Task.findById(id);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    if (task.status !== 'OPEN') {
      return next(new AppError('You can only apply to tasks that are OPEN.', 400));
    }

    if (task.posterId.toString() === req.user._id.toString()) {
      return next(new AppError('You cannot apply to your own posted task.', 400));
    }

    const alreadyApplied = task.applicants.some(
      (app) => app.helperId.toString() === req.user._id.toString()
    );
    if (alreadyApplied) {
      return next(new AppError('You have already applied to this task.', 400));
    }

    const updatedTask = await Task.findOneAndUpdate(
      {
        _id: id,
        status: 'OPEN',
        posterId: { $ne: req.user._id },
        'applicants.helperId': { $ne: req.user._id },
      },
      {
        $push: {
          applicants: {
            helperId: req.user._id,
            message: message ? message.trim() : '',
            appliedAt: new Date(),
          },
        },
      },
      { new: true, runValidators: true }
    )
      .populate('posterId', PUBLIC_USER_FIELDS)
      .populate('applicants.helperId', PUBLIC_USER_FIELDS);

    if (!updatedTask) {
      return next(new AppError('Task changed or you have already applied.', 400));
    }

    emitTaskEvent(req, 'task:updated', {
      type: 'applied',
      taskId: task._id,
      posterId: task.posterId,
      helperId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: 'Application submitted successfully.',
      task: updatedTask,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Poster approves an applicant -> IN_PROGRESS
// @route   PATCH /api/tasks/:id/approve
// @access  Private
const approveApplicant = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { helperId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid task ID format.', 400));
    }
    if (!helperId || !mongoose.Types.ObjectId.isValid(helperId)) {
      return next(new AppError('Valid helperId is required to approve an applicant.', 400));
    }

    const task = await Task.findById(id);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    if (task.posterId.toString() !== req.user._id.toString()) {
      return next(new AppError('Only the task poster can approve an applicant.', 403));
    }

    if (task.status !== 'OPEN') {
      return next(new AppError('Only OPEN tasks can be approved.', 400));
    }

    const hasApplied = task.applicants.some((app) => app.helperId.toString() === helperId);
    if (!hasApplied) {
      return next(new AppError('Selected student has not applied for this task.', 400));
    }

    const updatedTask = await Task.findOneAndUpdate(
      {
        _id: id,
        posterId: req.user._id,
        status: 'OPEN',
        'applicants.helperId': helperId,
      },
      { $set: { assignedHelperId: helperId, status: 'IN_PROGRESS' } },
      { new: true, runValidators: true }
    )
      .populate('posterId', CONTACT_USER_FIELDS)
      .populate('applicants.helperId', PUBLIC_USER_FIELDS)
      .populate('assignedHelperId', CONTACT_USER_FIELDS);

    if (!updatedTask) {
      return next(new AppError('Task changed before the applicant could be approved.', 400));
    }

    emitTaskEvent(req, 'task:updated', {
      type: 'approved',
      taskId: task._id,
      posterId: task.posterId,
      helperId,
    });

    res.status(200).json({
      success: true,
      message: 'Helper approved! Contact details are now revealed to both parties.',
      task: updatedTask,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Poster completes task + submits 1-5 rating -> updates helper stats
// @route   PATCH /api/tasks/:id/complete
// @access  Private
const completeTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid task ID format.', 400));
    }

    const parsedRating = Number(rating);
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return next(new AppError('Rating must be an integer between 1 and 5.', 400));
    }

    const session = await mongoose.startSession();
    let completedTaskId;
    let updatedTask;
    let posterId;
    let helperId;
    try {
      await session.withTransaction(async () => {
        const task = await Task.findById(id).session(session);
        if (!task) throw new AppError('Task not found.', 404);
        if (task.posterId.toString() !== req.user._id.toString()) {
          throw new AppError('Only the task poster can mark this task as completed.', 403);
        }
        if (task.status !== 'IN_PROGRESS') {
          throw new AppError('Only IN_PROGRESS tasks can be marked as completed.', 400);
        }
        if (!task.assignedHelperId) {
          throw new AppError('No helper is assigned to this task.', 400);
        }

        const helper = await User.findById(task.assignedHelperId).session(session);
        if (!helper) throw new AppError('Assigned helper account not found.', 404);

        const newRatingCount = helper.ratingCount + 1;
        const totalScore = helper.ratingAverage * helper.ratingCount + parsedRating;
        helper.ratingAverage = Number((totalScore / newRatingCount).toFixed(2));
        helper.ratingCount = newRatingCount;
        helper.tasksCompleted += 1;
        helper.totalPoints += task.rewardPoints || 10;
        await helper.save({ session });

        task.status = 'COMPLETED';
        task.ratingGiven = parsedRating;
        task.completedAt = new Date();
        await task.save({ session });

        updatedTask = await Task.findById(task._id)
          .session(session)
          .populate('posterId', CONTACT_USER_FIELDS)
          .populate('assignedHelperId', CONTACT_USER_FIELDS);

        completedTaskId = task._id;
        posterId = task.posterId;
        helperId = task.assignedHelperId;
      });
    } finally {
      await session.endSession();
    }

    emitTaskEvent(req, 'task:updated', {
      type: 'completed',
      taskId: completedTaskId,
      posterId,
      helperId,
    });

    res.status(200).json({
      success: true,
      message: 'Task marked as COMPLETED, reward released, and helper rating updated!',
      task: updatedTask,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Poster cancels an OPEN task
// @route   PATCH /api/tasks/:id/cancel
// @access  Private
const cancelTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid task ID format.', 400));
    }

    const task = await Task.findById(id);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    if (task.posterId.toString() !== req.user._id.toString()) {
      return next(new AppError('Only the task poster can cancel this task.', 403));
    }

    if (task.status !== 'OPEN') {
      return next(new AppError('Only OPEN tasks can be cancelled.', 400));
    }

    const cancelledTask = await Task.findOneAndUpdate(
      { _id: id, posterId: req.user._id, status: 'OPEN' },
      { $set: { status: 'CANCELLED' } },
      { new: true, runValidators: true }
    );
    if (!cancelledTask) {
      return next(new AppError('Task changed before it could be cancelled.', 400));
    }

    emitTaskEvent(req, 'task:updated', {
      type: 'cancelled',
      taskId: cancelledTask._id,
      posterId: cancelledTask.posterId,
    });

    res.status(200).json({
      success: true,
      message: 'Task cancelled successfully.',
      task: cancelledTask,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  createTask,
  getMyTasks,
  applyToTask,
  approveApplicant,
  completeTask,
  cancelTask,
};

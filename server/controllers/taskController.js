const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');

const PUBLIC_USER_FIELDS = 'name rollNumber department ratingAverage ratingCount tasksCompleted monthlyPoints';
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

    const rawEquippedTasks = await Task.find({
      $or: [{ assignedHelperId: userId }, { 'applicants.helperId': userId }],
    })
      .populate('posterId', CONTACT_USER_FIELDS)
      .populate('assignedHelperId', CONTACT_USER_FIELDS)
      .sort({ createdAt: -1 });

    // Only reveal Poster's email & phone if this user is the approved assignedHelperId
    const equippedTasks = rawEquippedTasks.map((task) => {
      const taskObj = task.toObject();
      const isAssignedHelper =
        taskObj.assignedHelperId &&
        taskObj.assignedHelperId._id.toString() === userId.toString() &&
        ['IN_PROGRESS', 'COMPLETED'].includes(taskObj.status);

      if (!isAssignedHelper && taskObj.posterId) {
        delete taskObj.posterId.email;
        delete taskObj.posterId.phone;
      }
      return taskObj;
    });

    res.status(200).json({
      success: true,
      postedTasks,
      equippedTasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Helper requests to equip a task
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
      return next(new AppError('You have already requested to equip this task.', 400));
    }

    task.applicants.push({
      helperId: req.user._id,
      message: message ? message.trim() : '',
      appliedAt: new Date(),
    });

    await task.save();

    const updatedTask = await Task.findById(task._id)
      .populate('posterId', PUBLIC_USER_FIELDS)
      .populate('applicants.helperId', PUBLIC_USER_FIELDS);

    emitTaskEvent(req, 'task:updated', {
      type: 'applied',
      taskId: task._id,
      posterId: task.posterId,
      helperId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: 'Request to equip submitted successfully.',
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

    task.assignedHelperId = helperId;
    task.status = 'IN_PROGRESS';
    await task.save();

    const updatedTask = await Task.findById(task._id)
      .populate('posterId', CONTACT_USER_FIELDS)
      .populate('applicants.helperId', PUBLIC_USER_FIELDS)
      .populate('assignedHelperId', CONTACT_USER_FIELDS);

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

    const task = await Task.findById(id);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    if (task.posterId.toString() !== req.user._id.toString()) {
      return next(new AppError('Only the task poster can mark this task as completed.', 403));
    }

    if (task.status !== 'IN_PROGRESS') {
      return next(new AppError('Only IN_PROGRESS tasks can be marked as completed.', 400));
    }

    if (!task.assignedHelperId) {
      return next(new AppError('No helper is assigned to this task.', 400));
    }

    const helper = await User.findById(task.assignedHelperId);
    if (!helper) {
      return next(new AppError('Assigned helper account not found.', 404));
    }

    // Recalculate helper stats accurately
    const newRatingCount = helper.ratingCount + 1;
    const totalScore = helper.ratingAverage * helper.ratingCount + parsedRating;
    helper.ratingAverage = Number((totalScore / newRatingCount).toFixed(2));
    helper.ratingCount = newRatingCount;
    helper.tasksCompleted += 1;
    helper.monthlyPoints += task.rewardPoints || 10;
    await helper.save();

    task.status = 'COMPLETED';
    task.ratingGiven = parsedRating;
    task.completedAt = new Date();
    await task.save();

    const updatedTask = await Task.findById(task._id)
      .populate('posterId', CONTACT_USER_FIELDS)
      .populate('assignedHelperId', CONTACT_USER_FIELDS);

    emitTaskEvent(req, 'task:updated', {
      type: 'completed',
      taskId: task._id,
      posterId: task.posterId,
      helperId: task.assignedHelperId,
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

    task.status = 'CANCELLED';
    await task.save();

    emitTaskEvent(req, 'task:updated', {
      type: 'cancelled',
      taskId: task._id,
      posterId: task.posterId,
    });

    res.status(200).json({
      success: true,
      message: 'Task cancelled successfully.',
      task,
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

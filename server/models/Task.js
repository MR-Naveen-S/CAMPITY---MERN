const mongoose = require('mongoose');

const TASK_CATEGORIES = [
  'Printout & Delivery',
  'Errands & Pickup',
  'Academic & Notes Help',
  'Tech Support',
  'Other',
];

const TASK_STATUSES = ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

const applicantSchema = new mongoose.Schema(
  {
    helperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: [300, 'Application note cannot exceed 300 characters'],
      default: '',
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Task description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    reward: {
      type: String,
      required: [true, 'Reward description is required'],
      trim: true,
      maxlength: [100, 'Reward cannot exceed 100 characters'],
    },
    rewardPoints: {
      type: Number,
      default: 10,
      min: [1, 'Reward points must be at least 1'],
      max: [500, 'Reward points cannot exceed 500'],
    },
    deadline: {
      type: Date,
      required: [true, 'Deadline is required'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: TASK_CATEGORIES,
        message: 'Invalid task category',
      },
    },
    pickupLocation: {
      type: String,
      trim: true,
      default: '',
      maxlength: [150, 'Pickup location cannot exceed 150 characters'],
    },
    dropoffLocation: {
      type: String,
      required: [true, 'Drop-off location is required'],
      trim: true,
      maxlength: [150, 'Drop-off location cannot exceed 150 characters'],
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Invalid task status',
      },
      default: 'OPEN',
    },
    posterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    applicants: {
      type: [applicantSchema],
      default: [],
    },
    assignedHelperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    ratingGiven: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for common queries (feed filtering, user dashboard)
taskSchema.index({ status: 1, category: 1, createdAt: -1 });
taskSchema.index({ posterId: 1, createdAt: -1 });
taskSchema.index({ assignedHelperId: 1, createdAt: -1 });

module.exports = mongoose.model('Task', taskSchema);
module.exports.TASK_CATEGORIES = TASK_CATEGORIES;
module.exports.TASK_STATUSES = TASK_STATUSES;

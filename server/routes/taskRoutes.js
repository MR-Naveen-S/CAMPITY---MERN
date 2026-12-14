const express = require('express');
const {
  getTasks,
  createTask,
  getMyTasks,
  applyToTask,
  approveApplicant,
  completeTask,
  cancelTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my-tasks', getMyTasks);
router.route('/').get(getTasks).post(createTask);

router.post('/:id/apply', applyToTask);
router.patch('/:id/approve', approveApplicant);
router.patch('/:id/complete', completeTask);
router.patch('/:id/cancel', cancelTask);

module.exports = router;

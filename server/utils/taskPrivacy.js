const CONTACT_VISIBLE_STATUSES = new Set(['IN_PROGRESS', 'COMPLETED']);

const sanitizeAppliedTaskContacts = (task, requesterId) => {
  const taskObject = typeof task.toObject === 'function' ? task.toObject() : task;
  const assignedHelper = taskObject.assignedHelperId;
  const assignedHelperId = assignedHelper?._id || assignedHelper;
  const isApprovedHelper =
    assignedHelperId &&
    assignedHelperId.toString() === requesterId.toString() &&
    CONTACT_VISIBLE_STATUSES.has(taskObject.status);

  if (!isApprovedHelper) {
    if (taskObject.posterId) {
      delete taskObject.posterId.email;
      delete taskObject.posterId.phone;
    }
    if (assignedHelper && typeof assignedHelper === 'object') {
      delete assignedHelper.email;
      delete assignedHelper.phone;
    }
  }

  return taskObject;
};

module.exports = { sanitizeAppliedTaskContacts };

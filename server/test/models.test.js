const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');
const { sanitizeAppliedTaskContacts } = require('../utils/taskPrivacy');

test('user schema requires student identity and a valid college email', async () => {
  const user = new User({ email: 'not-an-email', password: '12345' });
  const errors = await user.validate().catch((error) => error.errors);
  assert.ok(errors.name);
  assert.ok(errors.rollNumber);
  assert.ok(errors.department);
  assert.ok(errors.phone);
  assert.ok(errors.email);
  assert.ok(errors.password);
});

test('task schema rejects unsupported categories and reward values', async () => {
  const task = new Task({
    title: 'Pick up printouts',
    description: 'Collect a printout from the library.',
    reward: '10 points',
    rewardPoints: 0,
    deadline: new Date(Date.now() + 60_000),
    category: 'Unlisted category',
    dropoffLocation: 'Engineering block',
    posterId: new mongoose.Types.ObjectId(),
  });
  const errors = await task.validate().catch((error) => error.errors);
  assert.ok(errors.category);
  assert.ok(errors.rewardPoints);
});

test('task schema accepts a valid open task', async () => {
  const task = new Task({
    title: 'Pick up printouts',
    description: 'Collect a printout from the library.',
    reward: '10 points',
    rewardPoints: 10,
    deadline: new Date(Date.now() + 60_000),
    category: 'Printout & Delivery',
    dropoffLocation: 'Engineering block',
    posterId: new mongoose.Types.ObjectId(),
  });
  await task.validate();
  assert.equal(task.status, 'OPEN');
});

test('non-selected applicants cannot see the approved helper contact details', () => {
  const task = {
    status: 'IN_PROGRESS',
    posterId: { _id: 'poster-1', name: 'Poster', email: 'poster@example.test', phone: '111' },
    assignedHelperId: {
      _id: 'helper-1',
      name: 'Selected helper',
      email: 'helper@example.test',
      phone: '222',
    },
  };

  const result = sanitizeAppliedTaskContacts(task, 'applicant-2');
  assert.equal(result.posterId.email, undefined);
  assert.equal(result.posterId.phone, undefined);
  assert.equal(result.assignedHelperId.email, undefined);
  assert.equal(result.assignedHelperId.phone, undefined);
});

test('the selected helper can see poster contact after approval', () => {
  const task = {
    status: 'IN_PROGRESS',
    posterId: { _id: 'poster-1', name: 'Poster', email: 'poster@example.test', phone: '111' },
    assignedHelperId: { _id: 'helper-1', name: 'Selected helper', email: 'helper@example.test', phone: '222' },
  };

  const result = sanitizeAppliedTaskContacts(task, 'helper-1');
  assert.equal(result.posterId.email, 'poster@example.test');
  assert.equal(result.posterId.phone, '111');
  assert.equal(result.assignedHelperId.email, 'helper@example.test');
  assert.equal(result.assignedHelperId.phone, '222');
});

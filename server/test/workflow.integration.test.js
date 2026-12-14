const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const app = require('../server');

dotenv.config();

const mongoUri = process.env.CAMPITY_TEST_MONGO_URI;
const databaseName = mongoUri ? decodeURIComponent(new URL(mongoUri).pathname.split('/')[1] || '') : '';
let httpServer;

after(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  if (httpServer) await new Promise((resolve) => httpServer.close(resolve));
});

test(
  'student task lifecycle protects contact details and updates reputation',
  { skip: !mongoUri },
  async () => {
    assert.match(
      databaseName,
      /^campity_(test|assessment)(_|$)/,
      'CAMPITY_TEST_MONGO_URI must target a disposable campity_test_* or campity_assessment_* database'
    );
    assert.ok(process.env.JWT_SECRET, 'JWT_SECRET must be configured');

    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    httpServer = app.listen(0);
    await new Promise((resolve) => httpServer.once('listening', resolve));
    const baseUrl = `http://127.0.0.1:${httpServer.address().port}/api`;

    const request = async (path, { token, ...options } = {}) => {
      const response = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: {
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
        },
      });
      return { status: response.status, body: await response.json() };
    };

    const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const register = async (role) => {
      const result = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: `Workflow ${role}`,
          email: `workflow.${role}.${suffix}@kpriet.ac.in`,
          password: 'workflow123',
          rollNumber: `${role}${suffix}`,
          department: 'CSE',
          phone: '9876543210',
        }),
      });
      assert.equal(result.status, 201, JSON.stringify(result.body));
      return result.body;
    };

    const rejectedEmail = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Wrong Domain',
        email: `workflow.${suffix}@example.com`,
        password: 'workflow123',
        rollNumber: `WRONG${suffix}`,
        department: 'CSE',
        phone: '9876543210',
      }),
    });
    assert.equal(rejectedEmail.status, 400);

    const poster = await register('poster');
    const helper = await register('helper');
    assert.equal((await request('/auth/me', { token: poster.token })).status, 200);

    const created = await request('/tasks', {
      token: poster.token,
      method: 'POST',
      body: JSON.stringify({
        title: 'Pick up lab printouts',
        description: 'Collect the printouts before the lab begins.',
        category: 'Printout & Delivery',
        pickupLocation: 'Library',
        dropoffLocation: 'CSE Lab',
        deadline: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        reward: '₹40',
        rewardPoints: 25,
      }),
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const taskId = created.body.task._id;

    const feed = await request('/tasks?category=Printout%20%26%20Delivery', {
      token: helper.token,
    });
    assert.equal(feed.status, 200);
    assert.ok(feed.body.tasks.some((task) => task._id === taskId));

    assert.equal(
      (await request(`/tasks/${taskId}/apply`, {
        token: poster.token,
        method: 'POST',
        body: JSON.stringify({ message: 'Self application' }),
      })).status,
      400
    );
    assert.equal(
      (await request(`/tasks/${taskId}/apply`, {
        token: helper.token,
        method: 'POST',
        body: JSON.stringify({ message: 'I can help.' }),
      })).status,
      200
    );
    assert.equal(
      (await request(`/tasks/${taskId}/apply`, {
        token: helper.token,
        method: 'POST',
        body: JSON.stringify({ message: 'Duplicate application' }),
      })).status,
      400
    );

    const posterDashboard = await request('/tasks/my-tasks', { token: poster.token });
    const applicant = posterDashboard.body.postedTasks[0].applicants[0].helperId;
    assert.ok(applicant);
    assert.equal(applicant.email, undefined);
    assert.equal(applicant.phone, undefined);

    const approved = await request(`/tasks/${taskId}/approve`, {
      token: poster.token,
      method: 'PATCH',
      body: JSON.stringify({ helperId: helper.user._id }),
    });
    assert.equal(approved.status, 200, JSON.stringify(approved.body));
    assert.equal(approved.body.task.status, 'IN_PROGRESS');

    const helperDashboard = await request('/tasks/my-tasks', { token: helper.token });
    assert.equal(helperDashboard.status, 200);
    assert.equal(helperDashboard.body.appliedTasks[0].posterId.email, poster.user.email);
    assert.equal(helperDashboard.body.appliedTasks[0].posterId.phone, '9876543210');

    const completed = await request(`/tasks/${taskId}/complete`, {
      token: poster.token,
      method: 'PATCH',
      body: JSON.stringify({ rating: 5 }),
    });
    assert.equal(completed.status, 200, JSON.stringify(completed.body));
    assert.equal(completed.body.task.status, 'COMPLETED');

    const leaderboard = await request('/users/leaderboard', { token: helper.token });
    assert.equal(leaderboard.status, 200);
    assert.ok(leaderboard.body.leaderboard.some((entry) => entry._id === helper.user._id));
    const profile = await request(`/users/${helper.user._id}`, { token: poster.token });
    assert.equal(profile.status, 200);
    assert.equal(profile.body.user.tasksCompleted, 1);
    assert.equal(profile.body.user.totalPoints, 25);
    assert.equal(profile.body.user.ratingAverage, 5);
    assert.equal(profile.body.completedTasks.length, 1);
  }
);

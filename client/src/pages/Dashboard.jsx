import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import ApplicantModal from '../components/ApplicantModal';
import RatingModal from '../components/RatingModal';

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('posted');
  const [postedTasks, setPostedTasks] = useState([]);
  const [equippedTasks, setEquippedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Modal state
  const [applicantModalTask, setApplicantModalTask] = useState(null);
  const [approvingId, setApprovingId] = useState(null);
  const [ratingModalTask, setRatingModalTask] = useState(null);
  const [completing, setCompleting] = useState(false);

  const fetchMyTasks = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/tasks/my-tasks');
      const nextPosted = data.postedTasks || [];
      setPostedTasks(nextPosted);
      setEquippedTasks(data.equippedTasks || []);
      setApplicantModalTask((prev) =>
        prev ? nextPosted.find((t) => t._id === prev._id) || null : null
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your dashboard tasks.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyTasks();
    refreshUser();
  }, [fetchMyTasks, refreshUser]);

  useEffect(() => {
    const onTaskUpdated = () => {
      fetchMyTasks(true);
      refreshUser();
    };
    socket.on('task:updated', onTaskUpdated);
    return () => {
      socket.off('task:updated', onTaskUpdated);
    };
  }, [fetchMyTasks, refreshUser]);

  const handleApprove = async (taskId, helperId) => {
    setApprovingId(helperId);
    setError('');
    setFeedback('');
    try {
      const { data } = await api.patch(`/tasks/${taskId}/approve`, { helperId });
      setFeedback(data.message || 'Helper approved!');
      setApplicantModalTask(null);
      fetchMyTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve helper.');
    } finally {
      setApprovingId(null);
    }
  };

  const handleComplete = async (taskId, rating) => {
    setCompleting(true);
    setError('');
    setFeedback('');
    try {
      const { data } = await api.patch(`/tasks/${taskId}/complete`, { rating });
      setFeedback(data.message || 'Task completed and helper rated!');
      setRatingModalTask(null);
      fetchMyTasks();
      refreshUser();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete task.');
    } finally {
      setCompleting(false);
    }
  };

  const handleCancel = async (taskId) => {
    if (!window.confirm('Are you sure you want to cancel this open task?')) return;
    setError('');
    setFeedback('');
    try {
      const { data } = await api.patch(`/tasks/${taskId}/cancel`);
      setFeedback(data.message || 'Task cancelled.');
      fetchMyTasks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel task.');
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Manage your posted tasks and equipped tasks.</p>
        </div>
        <Link to="/create" className="btn btn-primary">
          Post New Task
        </Link>
      </div>

      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'posted' ? 'active' : ''}`}
          onClick={() => setActiveTab('posted')}
        >
          My Posted Tasks ({postedTasks.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'equipped' ? 'active' : ''}`}
          onClick={() => setActiveTab('equipped')}
        >
          My Equipped Tasks ({equippedTasks.length})
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="loading-state">Loading your tasks...</div>
      ) : activeTab === 'posted' ? (
        postedTasks.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontWeight: 600, marginBottom: '0.4rem' }}>
              You haven't posted any tasks yet.
            </p>
            <Link to="/create" className="btn btn-primary btn-sm" style={{ marginTop: '0.5rem' }}>
              Post Your First Task
            </Link>
          </div>
        ) : (
          <div className="task-grid">
            {postedTasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                extraContent={
                  task.assignedHelperId &&
                  ['IN_PROGRESS', 'COMPLETED'].includes(task.status) && (
                    <div className="contact-reveal">
                      <strong>Approved Helper:</strong>{' '}
                      <Link
                        to={`/profile/${task.assignedHelperId._id}`}
                        style={{ textDecoration: 'underline', fontWeight: 700 }}
                      >
                        {task.assignedHelperId.name}
                      </Link>{' '}
                      ({task.assignedHelperId.rollNumber})
                      <br />
                      Phone: <strong>{task.assignedHelperId.phone}</strong> · Email:{' '}
                      <strong>{task.assignedHelperId.email}</strong>
                      {task.status === 'COMPLETED' && task.ratingGiven && (
                        <div style={{ marginTop: '0.25rem' }}>
                          Rated: <strong>{'★'.repeat(task.ratingGiven)}</strong> ({task.ratingGiven}/5)
                        </div>
                      )}
                    </div>
                  )
                }
                footerActions={
                  task.status === 'OPEN' ? (
                    <>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setApplicantModalTask(task)}
                      >
                        Applicants ({task.applicants?.length || 0})
                      </button>
                      <button
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleCancel(task._id)}
                      >
                        Cancel Task
                      </button>
                    </>
                  ) : task.status === 'IN_PROGRESS' ? (
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => setRatingModalTask(task)}
                    >
                      Mark Completed & Rate
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {task.status === 'COMPLETED' ? 'Completed & Rewarded' : 'Cancelled'}
                    </span>
                  )
                }
              />
            ))}
          </div>
        )
      ) : equippedTasks.length === 0 ? (
        <div className="empty-state">
          <p style={{ fontWeight: 600, marginBottom: '0.4rem' }}>
            You haven't requested to equip any tasks yet.
          </p>
          <Link to="/" className="btn btn-primary btn-sm" style={{ marginTop: '0.5rem' }}>
            Browse Campus Feed
          </Link>
        </div>
      ) : (
        <div className="task-grid">
          {equippedTasks.map((task) => {
            const isAssigned = (task.assignedHelperId?._id || task.assignedHelperId) === user?._id;
            let helperStatusLabel = 'Pending Poster Approval';
            if (isAssigned && task.status === 'IN_PROGRESS') {
              helperStatusLabel = 'Approved — In Progress';
            } else if (isAssigned && task.status === 'COMPLETED') {
              helperStatusLabel = `Completed (Rated ${task.ratingGiven || '-'}/5 ★)`;
            } else if (task.status === 'CANCELLED') {
              helperStatusLabel = 'Cancelled by Poster';
            } else if (!isAssigned && task.status !== 'OPEN') {
              helperStatusLabel = 'Another helper was selected';
            }

            return (
              <TaskCard
                key={task._id}
                task={task}
                extraContent={
                  isAssigned && ['IN_PROGRESS', 'COMPLETED'].includes(task.status) ? (
                    <div className="contact-reveal">
                      <strong>Poster Contact Revealed:</strong>
                      <br />
                      Phone: <strong>{task.posterId?.phone}</strong> · Email:{' '}
                      <strong>{task.posterId?.email}</strong>
                    </div>
                  ) : null
                }
                footerActions={
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--primary)' }}>
                    {helperStatusLabel}
                  </span>
                }
              />
            );
          })}
        </div>
      )}

      <ApplicantModal
        task={applicantModalTask}
        onClose={() => setApplicantModalTask(null)}
        onApprove={handleApprove}
        approvingId={approvingId}
      />

      <RatingModal
        task={ratingModalTask}
        onClose={() => setRatingModalTask(null)}
        onSubmit={handleComplete}
        submitting={completing}
      />
    </div>
  );
}

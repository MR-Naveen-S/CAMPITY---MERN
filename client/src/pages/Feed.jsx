import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';

const CATEGORIES = [
  'All',
  'Printout & Delivery',
  'Errands & Pickup',
  'Academic & Notes Help',
  'Tech Support',
  'Other',
];

export default function Feed() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Apply modal state
  const [applyTask, setApplyTask] = useState(null);
  const [applyMessage, setApplyMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const [modalError, setModalError] = useState('');

  const fetchTasks = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== 'All') params.category = category;
      const { data } = await api.get('/tasks', { params });
      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load campus feed.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchTasks]);

  useEffect(() => {
    const onTaskUpdated = () => {
      fetchTasks(true);
    };
    socket.on('task:updated', onTaskUpdated);
    return () => {
      socket.off('task:updated', onTaskUpdated);
    };
  }, [fetchTasks]);

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!applyTask) return;
    setApplying(true);
    setError('');
    setModalError('');
    setFeedback('');
    try {
      const { data } = await api.post(`/tasks/${applyTask._id}/apply`, {
        message: applyMessage,
      });
      if (data.task) {
        setTasks((prev) => prev.map((t) => (t._id === data.task._id ? data.task : t)));
      }
      setFeedback(`Request to equip "${applyTask.title}" sent! The poster will review your profile.`);
      setApplyTask(null);
      setApplyMessage('');
      fetchTasks();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Could not submit application.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Campus Feed</h1>
          <p className="page-subtitle">Open tasks across campus.</p>
        </div>
        <Link to="/create" className="btn btn-primary">
          Post a Task
        </Link>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          className="form-input"
          placeholder="Search by title, description, or campus location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="loading-state">Loading open campus tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <p style={{ fontWeight: 600, marginBottom: '0.4rem' }}>No open tasks match your filter.</p>
          <p style={{ fontSize: '0.9rem' }}>Try clearing your search or post a new task!</p>
        </div>
      ) : (
        <div className="task-grid">
          {tasks.map((task) => {
            const isPoster = (task.posterId?._id || task.posterId) === user?._id;
            const hasApplied = task.applicants?.some(
              (a) => (a.helperId?._id || a.helperId) === user?._id
            );

            return (
              <TaskCard
                key={task._id}
                task={task}
                footerActions={
                  <>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {task.applicants?.length || 0} applicant
                      {task.applicants?.length === 1 ? '' : 's'}
                    </span>

                    {isPoster ? (
                      <Link to="/dashboard" className="btn btn-secondary btn-sm">
                        Manage in Dashboard
                      </Link>
                    ) : hasApplied ? (
                      <span className="badge badge-IN_PROGRESS">Requested</span>
                    ) : (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setApplyTask(task);
                          setApplyMessage('');
                          setModalError('');
                        }}
                      >
                        Request to Equip
                      </button>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
      )}

      {applyTask && (
        <div className="modal-backdrop" onClick={() => setApplyTask(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Request to Equip Task</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {applyTask.title}
                </p>
              </div>
              <button
                className="modal-close"
                onClick={() => setApplyTask(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleApplySubmit}>
              {modalError && <div className="alert alert-error">{modalError}</div>}
              <div className="alert alert-info" style={{ fontSize: '0.84rem' }}>
                Your verified profile (★ {user?.ratingAverage?.toFixed(1) || '0.0'} ·{' '}
                {user?.tasksCompleted || 0} tasks completed) will be shared with the poster.
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="applyMessage">
                  Short note to the Poster (optional)
                </label>
                <textarea
                  id="applyMessage"
                  className="form-textarea"
                  placeholder="e.g., I'm near the Campus Xerox shop right now and can deliver in 15 minutes."
                  maxLength={300}
                  value={applyMessage}
                  onChange={(e) => setApplyMessage(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setApplyTask(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={applying}>
                  {applying ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

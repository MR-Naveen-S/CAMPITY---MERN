import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { socket } from '../services/socket';

export default function Profile() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProfile = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/users/${id}`);
        setProfile(data.user);
        setCompletedTasks(data.completedTasks || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load student profile.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    const onTaskUpdated = (payload) => {
      if (payload?.type === 'completed') {
        fetchProfile(true);
      }
    };
    socket.on('task:updated', onTaskUpdated);
    return () => {
      socket.off('task:updated', onTaskUpdated);
    };
  }, [fetchProfile]);

  if (loading) {
    return (
      <div className="container">
        <div className="loading-state">Loading student profile...</div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Profile not found.'}</div>
        <Link to="/" className="btn btn-secondary">
          Back to Feed
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <div>
          <h1 className="page-title">{profile.name}</h1>
          <p className="page-subtitle">
            {profile.rollNumber} · {profile.department}
          </p>
        </div>

        <div className="stats-grid">
          <div className="stat-box">
            <div className="stat-value">★ {profile.ratingAverage?.toFixed(1) || '0.0'}</div>
            <div className="stat-label">Average Rating ({profile.ratingCount} reviews)</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{profile.tasksCompleted}</div>
            <div className="stat-label">Tasks Completed</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{profile.totalPoints}</div>
            <div className="stat-label">Total Points Earned</div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '1.5rem 0 0.85rem' }}>
        Recent Completed Tasks
      </h2>

      {completedTasks.length === 0 ? (
        <div className="empty-state">No completed tasks recorded yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {completedTasks.map((task) => (
            <div key={task._id} className="card" style={{ padding: '1rem 1.25rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <span className="badge badge-category" style={{ marginRight: '0.5rem' }}>
                    {task.category}
                  </span>
                  <strong>{task.title}</strong>
                </div>
                <span className="reward-pill">
                  {'★'.repeat(task.ratingGiven || 5)} ({task.ratingGiven || 5}/5)
                </span>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                Posted by {task.posterId?.name} ({task.posterId?.rollNumber}) · Reward:{' '}
                {task.reward} (+{task.rewardPoints} pts)
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

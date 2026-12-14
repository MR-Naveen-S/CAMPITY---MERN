import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

export default function Leaderboard() {
  const { user } = useAuth();
  const [leaders, setLeaders] = useState([]);
  const [leaderboardMonth, setLeaderboardMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLeaderboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/users/leaderboard');
      setLeaders(data.leaderboard || []);
      setLeaderboardMonth(data.month || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leaderboard.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  useEffect(() => {
    const onTaskUpdated = (payload) => {
      if (payload?.type === 'completed') {
        fetchLeaderboard(true);
      }
    };
    socket.on('task:updated', onTaskUpdated);
    return () => {
      socket.off('task:updated', onTaskUpdated);
    };
  }, [fetchLeaderboard]);

  const getRankBadge = (index) => `#${index + 1}`;
  const monthLabel = leaderboardMonth
    ? new Date(`${leaderboardMonth}-01T00:00:00`).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : 'this month';

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly Leaderboard</h1>
          <p className="page-subtitle">
            Top helpers for {monthLabel}, ranked by points earned from tasks completed this month.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading leaderboard rankings...</div>
      ) : leaders.length === 0 ? (
        <div className="empty-state">No helper rankings available yet.</div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>Department</th>
                  <th>Rating</th>
                  <th>Tasks This Month</th>
                  <th>Points This Month</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((helper, idx) => {
                  const isMe = helper._id === user?._id;
                  return (
                    <tr
                      key={helper._id}
                      style={isMe ? { backgroundColor: 'var(--primary-soft)' } : undefined}
                    >
                      <td style={{ fontWeight: 800 }}>{getRankBadge(idx)}</td>
                      <td>
                        <Link
                          to={`/profile/${helper._id}`}
                          style={{ fontWeight: 700, color: 'var(--primary)' }}
                        >
                          {helper.name} {isMe && '(You)'}
                        </Link>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {helper.rollNumber}
                        </div>
                      </td>
                      <td>{helper.department}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#b45309' }}>
                          ★ {helper.ratingAverage?.toFixed(1) || '0.0'}
                        </span>{' '}
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          ({helper.ratingCount || 0})
                        </span>
                      </td>
                      <td>{helper.monthlyTasksCompleted}</td>
                      <td>
                        <span className="reward-pill">{helper.monthlyPoints} pts</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';

export default function TaskCard({ task, footerActions, extraContent }) {
  const formatDeadline = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const poster = task.posterId;

  return (
    <article className="card task-card">
      <div>
        <div className="task-card-top">
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <span className="badge badge-category">{task.category}</span>
            <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
          </div>
          <span className="reward-pill">
            {task.reward} ({task.rewardPoints} pts)
          </span>
        </div>

        <h3 className="task-title">{task.title}</h3>
        <p className="task-desc">{task.description}</p>
      </div>

      <div className="task-meta">
        {task.pickupLocation && (
          <div className="task-meta-row">
            <span className="task-meta-label">Pickup</span>
            <span>{task.pickupLocation}</span>
          </div>
        )}
        <div className="task-meta-row">
          <span className="task-meta-label">Drop-off</span>
          <span>{task.dropoffLocation}</span>
        </div>
        <div className="task-meta-row">
          <span className="task-meta-label">Deadline</span>
          <span>{formatDeadline(task.deadline)}</span>
        </div>
        {poster && (
          <div className="task-meta-row">
            <span className="task-meta-label">Posted by</span>
            <Link
              to={`/profile/${poster._id}`}
              style={{ color: 'var(--primary)', fontWeight: 600 }}
            >
              {poster.name} ({poster.rollNumber})
            </Link>
          </div>
        )}
      </div>

      {extraContent}

      {footerActions && <div className="task-footer">{footerActions}</div>}
    </article>
  );
}

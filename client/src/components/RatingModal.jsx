import { useState } from 'react';

export default function RatingModal({ task, onClose, onSubmit, submitting }) {
  const [rating, setRating] = useState(5);

  if (!task) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(task._id, rating);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Complete & Rate Helper</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              {task.title}
            </p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <p style={{ fontSize: '0.92rem', marginBottom: '0.5rem' }}>
            Helper: <strong>{task.assignedHelperId?.name}</strong> (
            {task.assignedHelperId?.rollNumber})
          </p>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Marking this task complete will release <strong>{task.reward}</strong> and award{' '}
            <strong>{task.rewardPoints} monthly points</strong>.
          </p>

          <div style={{ marginTop: '1rem' }}>
            <label className="form-label">Rate your experience (1 to 5 stars)</label>
            <div className="star-picker">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`star-btn ${star <= rating ? 'active' : ''}`}
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                >
                  ★
                </button>
              ))}
              <span style={{ alignSelf: 'center', marginLeft: '0.5rem', fontWeight: 600 }}>
                {rating} / 5
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={submitting}>
              {submitting ? 'Completing...' : 'Complete & Release Reward'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

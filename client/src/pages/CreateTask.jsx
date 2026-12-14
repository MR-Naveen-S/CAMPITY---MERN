import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const CATEGORIES = [
  'Printout & Delivery',
  'Errands & Pickup',
  'Academic & Notes Help',
  'Tech Support',
  'Other',
];

export default function CreateTask() {
  const navigate = useNavigate();

  const defaultDeadline = () => {
    const d = new Date(Date.now() + 3 * 60 * 60 * 1000);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Printout & Delivery',
    pickupLocation: '',
    dropoffLocation: '',
    deadline: defaultDeadline(),
    reward: '',
    rewardPoints: 20,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/tasks', {
        ...formData,
        rewardPoints: Number(formData.rewardPoints) || 10,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Post a Task</h1>
          <p className="page-subtitle">
            Contact details are shared only after you approve a helper.
          </p>
        </div>
      </div>

      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="title">
              Task Title
            </label>
            <input
              id="title"
              name="title"
              type="text"
              className="form-input"
              placeholder="e.g., Urgent 10-page Lab Record Printout from Campus Xerox to CSE Block"
              maxLength={120}
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              className="form-textarea"
              placeholder="Include binding instructions, item details, or any special notes..."
              maxLength={1000}
              value={formData.description}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                name="category"
                className="form-select"
                value={formData.category}
                onChange={handleChange}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="deadline">
                Deadline
              </label>
              <input
                id="deadline"
                name="deadline"
                type="datetime-local"
                className="form-input"
                value={formData.deadline}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="pickupLocation">
                Pickup Location (optional)
              </label>
              <input
                id="pickupLocation"
                name="pickupLocation"
                type="text"
                className="form-input"
                placeholder="e.g., Campus Printing Shop"
                value={formData.pickupLocation}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="dropoffLocation">
                Drop-off Location
              </label>
              <input
                id="dropoffLocation"
                name="dropoffLocation"
                type="text"
                className="form-input"
                placeholder="e.g., C-Block Room 204"
                value={formData.dropoffLocation}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="reward">
                Reward Description
              </label>
              <input
                id="reward"
                name="reward"
                type="text"
                className="form-input"
                placeholder="e.g., ₹40 + Coffee Treat"
                value={formData.reward}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rewardPoints">
                Monthly Leaderboard Points
              </label>
              <input
                id="rewardPoints"
                name="rewardPoints"
                type="number"
                min={1}
                max={500}
                className="form-input"
                value={formData.rewardPoints}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

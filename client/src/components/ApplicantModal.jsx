import { Link } from 'react-router-dom';

export default function ApplicantModal({ task, onClose, onApprove, approvingId }) {
  if (!task) return null;

  const applicants = task.applicants || [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Review & Approve Helper</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              {task.title}
            </p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        {applicants.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem 1rem' }}>
            No students have applied to help with this task yet.
          </div>
        ) : (
          <div>
            {applicants.map((app) => {
              const helper = app.helperId;
              if (!helper) return null;
              const isApproving = approvingId === helper._id;

              return (
                <div key={helper._id} className="applicant-item">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <Link
                        to={`/profile/${helper._id}`}
                        style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '1rem' }}
                      >
                        {helper.name}
                      </Link>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {helper.rollNumber} · {helper.department}
                      </div>
                      <div style={{ fontSize: '0.84rem', marginTop: '0.35rem', fontWeight: 600 }}>
                        ★ {helper.ratingAverage?.toFixed(1) || '0.0'} ({helper.ratingCount || 0}{' '}
                        ratings) · {helper.tasksCompleted || 0} tasks completed
                      </div>
                    </div>

                    <button
                      className="btn btn-success btn-sm"
                      disabled={Boolean(approvingId)}
                      onClick={() => onApprove(task._id, helper._id)}
                    >
                      {isApproving ? 'Approving...' : 'Approve Helper'}
                    </button>
                  </div>

                  {app.message && (
                    <p
                      style={{
                        marginTop: '0.6rem',
                        fontSize: '0.88rem',
                        background: 'var(--surface)',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                      }}
                    >
                      "{app.message}"
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

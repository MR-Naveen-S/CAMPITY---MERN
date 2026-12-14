import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!isAuthenticated) {
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <div className="mobile-topbar">
        <Link to="/" style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--primary)' }}>
          Campity
        </Link>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {mobileOpen && <div className="sidebar-backdrop" onClick={closeMobile} />}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div>
          <Link to="/" className="sidebar-brand" onClick={closeMobile}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
              <img src="/favicon.svg" alt="Campity logo" width="26" height="26" />
              <span>Campity</span>
            </span>
          </Link>

          <nav className="sidebar-nav">
            <NavLink
              to="/"
              end
              onClick={closeMobile}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              Campus Feed
            </NavLink>
            <NavLink
              to="/create"
              onClick={closeMobile}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              Post Task
            </NavLink>
            <NavLink
              to="/dashboard"
              onClick={closeMobile}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/leaderboard"
              onClick={closeMobile}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              Leaderboard
            </NavLink>
            <NavLink
              to={`/profile/${user._id}`}
              onClick={closeMobile}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              Profile
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          <Link to={`/profile/${user._id}`} className="sidebar-user" onClick={closeMobile}>
            <div className="sidebar-user-name">{user.name}</div>
            <div className="sidebar-user-meta">
              {user.rollNumber} · {user.totalPoints} total pts
            </div>
          </Link>
          <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

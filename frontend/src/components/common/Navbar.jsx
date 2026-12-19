import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Logo from './Logo';
import Button from './Button';
import ThreeThemeToggle from './ThreeThemeToggle';

export default function Navbar() {
  const { user } = useAuth();

  return (
    <header className="apple-nav">
      <div className="apple-nav-inner">
        <Link to="/" style={{ display: 'flex', alignItems: 'center' }}>
          <Logo size={28} showText />
        </Link>

        {user ? (
          <>
            <nav className="nav-links nav-links-desktop">
              <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Overview
              </NavLink>
              <NavLink to="/credentials" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Credentials
              </NavLink>
              <NavLink to="/transactions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Transactions
              </NavLink>
              <NavLink to="/guide" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Option A Guide
              </NavLink>
              <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Profile
              </NavLink>
            </nav>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <ThreeThemeToggle />
              <Link
                to="/profile"
                style={{
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                }}
              >
                {user.name}
              </Link>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ThreeThemeToggle />
            <NavLink to="/guide" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Docs
            </NavLink>
            <Link to="/login">
              <Button variant="secondary" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">
                Get Started
              </Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

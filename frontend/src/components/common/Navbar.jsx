import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Logo from './Logo';
import Button from './Button';
import ThreeThemeToggle from './ThreeThemeToggle';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/credentials', label: 'Credentials' },
  { to: '/payment-links', label: 'Links & QR' },
  { to: '/integrations', label: 'Integrations' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/guide', label: 'Option A Guide' },
  { to: '/profile', label: 'Profile' },
];

export default function Navbar() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="apple-nav">
      <div className="apple-nav-inner">
        <Link to="/" onClick={closeMenu} style={{ display: 'flex', alignItems: 'center' }}>
          <Logo size={28} showText />
        </Link>

        {user ? (
          <>
            <nav className="nav-links nav-links-desktop">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ThreeThemeToggle />
              <Link
                to="/profile"
                className="nav-user-desktop"
                style={{
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                }}
              >
                {user.name}
              </Link>
              <button
                type="button"
                className="mobile-menu-btn"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ThreeThemeToggle />
            <NavLink
              to="/guide"
              className={({ isActive }) => `nav-link nav-links-desktop ${isActive ? 'active' : ''}`}
            >
              Docs
            </NavLink>
            <Link to="/login" className="nav-links-desktop">
              <Button variant="secondary" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/register" className="nav-links-desktop">
              <Button variant="primary" size="sm">
                Get Started
              </Button>
            </Link>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        )}
      </div>

      {menuOpen && (
        <div className="mobile-nav-drawer">
          {user ? (
            <>
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={closeMenu}
                  className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </>
          ) : (
            <>
              <NavLink
                to="/guide"
                onClick={closeMenu}
                className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}
              >
                Docs
              </NavLink>
              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <Link to="/login" onClick={closeMenu} style={{ flex: 1 }}>
                  <Button variant="secondary" size="sm" style={{ width: '100%' }}>
                    Sign in
                  </Button>
                </Link>
                <Link to="/register" onClick={closeMenu} style={{ flex: 1 }}>
                  <Button variant="primary" size="sm" style={{ width: '100%' }}>
                    Get Started
                  </Button>
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
}

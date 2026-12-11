import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-slate-800 text-amber-300' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`;

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate('/');
  };

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={closeMenu}>
        Browse
      </NavLink>
      {user && (
        <NavLink to="/my-reviews" className={linkClass} onClick={closeMenu}>
          My reviews
        </NavLink>
      )}
      {isAdmin && (
        <NavLink to="/admin" className={linkClass} onClick={closeMenu}>
          Admin panel
        </NavLink>
      )}
    </>
  );

  const account = user ? (
    <>
      <span className="px-3 py-2 text-sm text-slate-400">
        Hi, <strong className="text-white">{user.username}</strong>
        {isAdmin && <span className="ml-2 rounded bg-amber-400/20 px-1.5 py-0.5 text-xs text-amber-300">admin</span>}
      </span>
      <button type="button" onClick={handleLogout} className="btn btn-secondary">
        Log out
      </button>
    </>
  ) : (
    <>
      <Link to="/login" className="btn btn-ghost" onClick={closeMenu}>
        Log in
      </Link>
      <Link to="/register" className="btn btn-primary" onClick={closeMenu}>
        Sign up
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/85 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8" aria-label="Main">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight" onClick={closeMenu}>
          <span aria-hidden="true">🎞️</span>
          <span>
            Reel<span className="text-amber-400">Review</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">{links}</div>
        <div className="hidden items-center gap-2 md:flex">{account}</div>

        <button
          type="button"
          className="btn btn-ghost md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </nav>

      {menuOpen && (
        <div id="mobile-menu" className="flex flex-col gap-1 border-t border-slate-800 px-4 py-3 md:hidden">
          {links}
          <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">{account}</div>
        </div>
      )}
    </header>
  );
}

import { Link, NavLink } from 'react-router-dom';
import { LogOut, Route, Rss, UserRound, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/format';
import { Avatar } from './Avatar';
import { Logo } from './Logo';

const NAV_ITEMS = [
  { to: '/', label: 'Моя дорожка', icon: Route, end: true },
  { to: '/stadium', label: 'Большая дорожка', icon: Users, end: false },
  { to: '/feed', label: 'Лента', icon: Rss, end: false },
];

export function Header() {
  const { state, logout } = useApp();
  if (!state) return null;
  const me = state.me;

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <Link to="/" className="app-header__brand" aria-label="Забег 2027 — на главную">
          <Logo compact />
        </Link>
        <nav className="app-nav" aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cn('app-nav__link', isActive && 'app-nav__link--active')}
            >
              <item.icon size={16} />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <NavLink
            to={`/profile/${me.id}`}
            className={({ isActive }) => cn('app-nav__link', isActive && 'app-nav__link--active')}
          >
            <UserRound size={16} />
            <span>Профиль</span>
          </NavLink>
        </nav>
        <div className="app-header__user">
          <Link to={`/profile/${me.id}`} className="user-chip">
            <Avatar name={me.fullName} photoUrl={me.photoUrl} size="xs" />
            <span className="user-chip__name">{me.fullName.split(' ')[0]}</span>
          </Link>
          <button
            type="button"
            className="icon-btn"
            onClick={logout}
            title="Сменить бегуна"
            aria-label="Сменить бегуна"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}

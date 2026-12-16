import { NavLink } from 'react-router-dom';
import { Route, Rss, UserRound, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/format';

export function MobileNav() {
  const { state } = useApp();
  if (!state) return null;
  const items = [
    { to: '/', label: 'Моя', icon: Route, end: true },
    { to: '/stadium', label: 'Дорожка', icon: Users, end: false },
    { to: '/feed', label: 'Лента', icon: Rss, end: false },
    { to: `/profile/${state.me.id}`, label: 'Профиль', icon: UserRound, end: false },
  ];
  return (
    <nav className="mobile-nav" aria-label="Мобильная навигация">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => cn('mobile-nav__item', isActive && 'mobile-nav__item--active')}
        >
          <item.icon size={20} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

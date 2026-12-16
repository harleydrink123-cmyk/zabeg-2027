import { BADGE_MAP, BADGES } from '../data/moods';
import { cn } from '../lib/format';
import type { BadgeId } from '../types';

export function BadgesRow({
  badges,
  size = 'md',
  showLocked = false,
  className,
}: {
  badges: BadgeId[];
  size?: 'sm' | 'md';
  showLocked?: boolean;
  className?: string;
}) {
  const owned = new Set(badges);
  const items = showLocked ? BADGES : BADGES.filter((badge) => owned.has(badge.id));
  if (items.length === 0) {
    return <span className="badges-empty">Пока без достижений — всё впереди</span>;
  }
  return (
    <div className={cn('badges', `badges--${size}`, className)}>
      {items.map((badge) => {
        const has = owned.has(badge.id);
        return (
          <span
            key={badge.id}
            className={cn('badge-chip', !has && 'badge-chip--locked')}
            title={has ? `${badge.title}: ${badge.description}` : `Ещё не получено: ${badge.description}`}
          >
            <span className="badge-chip__emoji" aria-hidden="true">
              {badge.emoji}
            </span>
            <span className="badge-chip__title">{badge.title}</span>
          </span>
        );
      })}
    </div>
  );
}

export function BadgeList({ badges }: { badges: BadgeId[] }) {
  if (badges.length === 0) return null;
  return (
    <div className="badge-list">
      {badges.map((id) => {
        const badge = BADGE_MAP[id];
        return (
          <div key={id} className="badge-item">
            <span className="badge-item__emoji" aria-hidden="true">
              {badge.emoji}
            </span>
            <div>
              <strong>{badge.title}</strong>
              <small>{badge.description}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}

import { formatPercent } from '../lib/format';
import type { Runner } from '../types';
import { Avatar } from './Avatar';

export function HeroTrack({ runners }: { runners: Runner[] }) {
  const leaders = runners
    .slice()
    .sort((a, b) => b.avgProgress - a.avgProgress || b.goalsCompleted - a.goalsCompleted)
    .slice(0, 4);
  const display =
    leaders.length > 0
      ? leaders
      : [
          {
            id: 'demo-1',
            fullName: 'Первый бегун',
            position: '',
            about: '',
            photoUrl: null,
            avgProgress: 0.78,
          },
          {
            id: 'demo-2',
            fullName: 'Второй бегун',
            position: '',
            about: '',
            photoUrl: null,
            avgProgress: 0.54,
          },
          {
            id: 'demo-3',
            fullName: 'Третий бегун',
            position: '',
            about: '',
            photoUrl: null,
            avgProgress: 0.31,
          },
        ];

  return (
    <div className="hero-track" aria-label="Лидеры на большой дорожке">
      <div className="hero-track__head">
        <span className="hero-track__live">
          <i />
          Большая дорожка
        </span>
        <span className="hero-track__caption">позиция = средний прогресс</span>
      </div>
      <div className="hero-track__lanes">
        {display.map((runner, index) => {
          const progress = Math.min(1, Math.max(0.04, runner.avgProgress || 0.08));
          return (
            <div className="hero-lane" key={runner.id}>
              <div className="hero-lane__meta">
                <span className="hero-lane__rank">{index + 1}</span>
                <Avatar name={runner.fullName} photoUrl={runner.photoUrl} size="xs" />
                <strong>{runner.fullName}</strong>
                <span className="hero-lane__pct">{formatPercent(runner.avgProgress)}</span>
              </div>
              <div
                className="hero-lane__track"
                style={{ '--hero-p': progress } as React.CSSProperties}
              >
                <span className="hero-lane__fill" style={{ width: `${progress * 100}%` }} />
                <span className="hero-lane__runner">
                  <Avatar name={runner.fullName} photoUrl={runner.photoUrl} size="xs" />
                </span>
                <span className="hero-lane__finish">🏁</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

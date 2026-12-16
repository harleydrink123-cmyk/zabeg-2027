import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import { cn, formatPercent } from '../lib/format';
import type { Runner } from '../types';
import { Avatar } from './Avatar';

export type StadiumMetric = 'avgProgress' | 'progressProfessional' | 'progressPersonal';

const MEDALS = ['🥇', '🥈', '🥉'];

export function laneProgress(runner: Runner, metric: StadiumMetric): number {
  return Math.min(1, Math.max(0, runner[metric] ?? 0));
}

export function StadiumTrack({
  runners,
  metric,
  meId,
}: {
  runners: Runner[];
  metric: StadiumMetric;
  meId?: string;
}) {
  const sorted = runners
    .slice()
    .sort(
      (a, b) =>
        laneProgress(b, metric) - laneProgress(a, metric) ||
        b.goalsCompleted - a.goalsCompleted ||
        a.fullName.localeCompare(b.fullName, 'ru'),
    );

  return (
    <div className="stadium-track">
      {sorted.map((runner, index) => {
        const rank = index + 1;
        const progress = laneProgress(runner, metric);
        const isMe = runner.id === meId;
        const topClass = rank <= 3 ? `lane--top${rank}` : '';
        const goalsInGroup = metric === 'avgProgress' ? runner.goalsTotal : null;
        return (
          <Link
            key={runner.id}
            to={`/profile/${runner.id}`}
            className={cn('lane', topClass, isMe && 'lane--me')}
            style={{ '--lane-progress': progress } as CSSProperties}
            aria-label={`${runner.fullName}: ${formatPercent(progress)} прогресса`}
          >
            <div className="lane__meta">
              <span className={cn('lane__rank', rank <= 3 && `lane__rank--${rank}`)}>
                {rank <= 3 ? MEDALS[rank - 1] : rank}
              </span>
              <Avatar name={runner.fullName} photoUrl={runner.photoUrl} size="sm" ring={isMe} />
              <div className="lane__person">
                <strong>
                  {runner.fullName}
                  {isMe && <em className="lane__you">это вы</em>}
                </strong>
                <span>{runner.position || 'Участник забега'}</span>
              </div>
              <div className="lane__nums">
                <strong>{formatPercent(progress)}</strong>
                <span>
                  {goalsInGroup !== null
                    ? `${runner.goalsCompleted}/${runner.goalsTotal} целей`
                    : runner.goalsCompleted > 0
                      ? `${runner.goalsCompleted} финишей`
                      : 'в пути'}
                  {runner.streakWeeks >= 2 && (
                    <em className="lane__streak">
                      <Flame size={11} /> {runner.streakWeeks}
                    </em>
                  )}
                </span>
              </div>
            </div>
            <div className="lane__track" aria-hidden="true">
              <div className="lane__fill" />
              <span className="lane__tick" style={{ left: '25%' }} />
              <span className="lane__tick" style={{ left: '50%' }} />
              <span className="lane__tick" style={{ left: '75%' }} />
              <div className="lane__runner">
                <Avatar name={runner.fullName} photoUrl={runner.photoUrl} size="sm" />
                <span className="lane__runner-speed" />
              </div>
              <span className="lane__finish" title="Финиш">
                🏁
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

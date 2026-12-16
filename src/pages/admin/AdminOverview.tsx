import { Link } from 'react-router-dom';
import {
  Activity,
  Flag,
  MessageCircleHeart,
  RefreshCw,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { ProgressBar } from '../../components/GoalCard';
import { formatDateTime, formatPercent } from '../../lib/format';
import type { AdminData } from '../../types';

export function AdminOverview({
  data,
  onRefresh,
  refreshing,
}: {
  data: AdminData;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const activeEmployees = data.employees.filter((item) => item.isActive);
  const visibleGoals = data.goals.filter((goal) => !goal.isHidden);
  const completedGoals = visibleGoals.filter((goal) => goal.isCompleted);
  const visibleUpdates = data.updates.filter((update) => !update.isHidden);
  const totalReactions = visibleUpdates.reduce(
    (sum, update) =>
      sum +
      update.reactions.clap +
      update.reactions.fire +
      update.reactions.muscle +
      update.reactions.heart,
    0,
  );
  const teamGoal = data.settings.teamGoal;
  const teamRatio = teamGoal > 0 ? Math.min(1, completedGoals.length / teamGoal) : 0;
  const leaders = activeEmployees
    .filter((employee) => employee.goalsTotal > 0)
    .slice()
    .sort(
      (a, b) =>
        b.avgProgress - a.avgProgress ||
        b.goalsCompleted - a.goalsCompleted ||
        a.fullName.localeCompare(b.fullName, 'ru'),
    )
    .slice(0, 5);
  const recentUpdates = data.updates
    .filter((update) => !update.isHidden)
    .slice(0, 6);

  return (
    <div className="admin-overview">
      {data.settings.finaleMode && (
        <div className="finale-banner">
          <Trophy size={18} />
          <div>
            <strong>Финальный режим включён</strong>
            <span>Коллеги видят итоги, но не могут менять цели и отправлять отчёты.</span>
          </div>
        </div>
      )}

      <div className="admin-stat-grid">
        <div className="admin-stat">
          <span className="admin-stat__icon"><Users size={19} /></span>
          <strong>{activeEmployees.length}</strong>
          <span>активных бегунов</span>
          <small>всего профилей: {data.employees.length}</small>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon"><Target size={19} /></span>
          <strong>{visibleGoals.length}</strong>
          <span>целей на год</span>
          <small>скрыто: {data.goals.length - visibleGoals.length}</small>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon"><Flag size={19} /></span>
          <strong>{completedGoals.length}</strong>
          <span>завершённых целей</span>
          <small>{formatPercent(visibleGoals.length ? completedGoals.length / visibleGoals.length : 0)} от всех целей</small>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon"><Activity size={19} /></span>
          <strong>{visibleUpdates.length}</strong>
          <span>отчётов о прогрессе</span>
          <small>скрыто: {data.updates.length - visibleUpdates.length}</small>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon"><MessageCircleHeart size={19} /></span>
          <strong>{totalReactions}</strong>
          <span>реакций поддержки</span>
          <small>от коллег</small>
        </div>
      </div>

      <div className="admin-columns">
        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <span className="eyebrow">Командная цель</span>
              <h2>{completedGoals.length} из {teamGoal} целей</h2>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={onRefresh} disabled={refreshing}>
              <RefreshCw size={14} className={refreshing ? 'spin' : undefined} /> Обновить
            </button>
          </div>
          <ProgressBar value={teamRatio} />
          <p className="admin-muted">
            Цель команды — {teamGoal} завершённых целей за год. Осталось{' '}
            {Math.max(0, teamGoal - completedGoals.length)}.
          </p>
          <div className="admin-mini-stats">
            <span><b>{activeEmployees.length}</b> бегунов</span>
            <span><b>{visibleGoals.length}</b> целей</span>
            <span><b>{completedGoals.length}</b> финишей</span>
            <span><b>{formatPercent(teamRatio)}</b> командный прогресс</span>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <span className="eyebrow">Лидеры</span>
              <h2>Топ бегунов</h2>
            </div>
          </div>
          {leaders.length === 0 ? (
            <p className="admin-muted">Пока никто не поставил цели.</p>
          ) : (
            <div className="admin-leaders">
              {leaders.map((leader, index) => (
                <Link key={leader.id} to={`/profile/${leader.id}`} className="admin-leader-row">
                  <span className={`leader-row__rank leader-row__rank--${index + 1}`}>
                    {index + 1}
                  </span>
                  <Avatar name={leader.fullName} photoUrl={leader.photoUrl} size="sm" />
                  <span className="admin-leader-row__who">
                    <strong>{leader.fullName}</strong>
                    <small>{leader.goalsCompleted} из {leader.goalsTotal} целей · {leader.updatesCount} отчётов</small>
                  </span>
                  <strong>{formatPercent(leader.avgProgress)}</strong>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card__head">
          <div>
            <span className="eyebrow">Активность</span>
            <h2>Последние отчёты</h2>
          </div>
        </div>
        {recentUpdates.length === 0 ? (
          <p className="admin-muted">Коллеги ещё не присылали отчётов.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Бегун</th>
                  <th>Цель</th>
                  <th>Прогресс</th>
                  <th>Комментарий</th>
                  <th>Когда</th>
                </tr>
              </thead>
              <tbody>
                {recentUpdates.map((update) => (
                  <tr key={update.id}>
                    <td>
                      <span className="admin-person">
                        <Avatar name={update.employeeName} photoUrl={update.employeePhotoUrl} size="xs" />
                        {update.employeeName}
                      </span>
                    </td>
                    <td>{update.goalTitle}</td>
                    <td><strong>{formatPercent(update.progress)}</strong></td>
                    <td className="admin-note-cell">{update.note || '—'}</td>
                    <td className="admin-muted">{formatDateTime(update.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

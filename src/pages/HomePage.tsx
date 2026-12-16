import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Flag,
  Pencil,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { BadgesRow } from '../components/BadgesRow';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EditProfileModal } from '../components/EditProfileModal';
import { EmptyState } from '../components/EmptyState';
import { GoalCard, ProgressBar } from '../components/GoalCard';
import { GoalFormModal } from '../components/GoalFormModal';
import { ReportProgressModal } from '../components/ReportProgressModal';
import { useApp } from '../context/AppContext';
import {
  formatDateShort,
  formatNumber,
  formatPercent,
  getErrorMessage,
  plural,
  progressWord,
} from '../lib/format';
import type { Goal, GoalDraft } from '../types';

interface GoalModalState {
  open: boolean;
  mode: 'create' | 'edit';
  goal: Goal | null;
}

export function HomePage() {
  const {
    state,
    createGoal,
    updateGoalDetails,
    deleteGoal,
    showToast,
  } = useApp();
  const [goalModal, setGoalModal] = useState<GoalModalState>({
    open: false,
    mode: 'create',
    goal: null,
  });
  const [reportGoal, setReportGoal] = useState<Goal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  if (!state) return null;

  const { me, myGoals, myStats, team, settings, runners, recentUpdates, phase } = state;
  const firstName = me.fullName.split(' ')[0] || me.fullName;
  const finaleMode = settings.finaleMode || phase === 'finale';
  const goalsLeft = Math.max(0, settings.maxGoalsPerUser - myGoals.length);
  const teamRatio = team.teamGoal > 0 ? Math.min(1, team.completedGoals / team.teamGoal) : 0;
  const progress = Math.min(1, Math.max(0, myStats.avgProgress));

  const leaders = runners
    .slice()
    .sort(
      (a, b) =>
        b.avgProgress - a.avgProgress ||
        b.goalsCompleted - a.goalsCompleted ||
        a.fullName.localeCompare(b.fullName, 'ru'),
    )
    .slice(0, 3);

  const openCreate = () => {
    setGoalModal({ open: true, mode: 'create', goal: null });
  };

  const openEdit = (goal: Goal) => {
    setGoalModal({ open: true, mode: 'edit', goal });
  };

  const handleGoalSubmit = async (draft: GoalDraft) => {
    if (goalModal.mode === 'edit' && goalModal.goal) {
      await updateGoalDetails(goalModal.goal.id, draft);
    } else {
      await createGoal(draft);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGoal(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-wrap home-page">
      {finaleMode && (
        <div className="finale-banner">
          <Trophy size={18} />
          <div>
            <strong>Финал забега!</strong>
            <span>Приём новых целей и отчётов остановлен — самое время подвести итоги и поддержать коллег.</span>
          </div>
        </div>
      )}

      <section className="home-hero card">
        <div className="home-hero__left">
          <span className="eyebrow">
            <Sparkles size={14} /> Моя дорожка · {settings.seasonYear}
          </span>
          <h1>
            {myGoals.length > 0
              ? `${firstName}, вы на ${formatPercent(progress)} пути!`
              : `${firstName}, готовы начать забег?`}
          </h1>
          <p className="home-hero__lead">
            {myGoals.length > 0
              ? `${progressWord(progress)} — отличный момент, чтобы рассказать коллегам о следующем шаге.`
              : 'Поставьте первую цель на год — профессиональную или личную. Каждый отчёт будет двигать ваш бегунок по дорожке.'}
          </p>

          <div className="home-hero__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={openCreate}
              disabled={finaleMode || goalsLeft <= 0}
              title={
                finaleMode
                  ? 'Забег завершён'
                  : goalsLeft <= 0
                    ? 'Достигнут лимит целей'
                    : undefined
              }
            >
              <Plus size={17} /> Добавить цель
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setProfileOpen(true)}>
              <Pencil size={15} /> Редактировать профиль
            </button>
          </div>

          <div className="home-stats">
            <div className="mini-stat">
              <span className="mini-stat__icon"><Target size={17} /></span>
              <strong>{myStats.goalsCompleted} / {myStats.goalsTotal}</strong>
              <small>целей закрыто</small>
            </div>
            <div className="mini-stat">
              <span className="mini-stat__icon"><TrendingUp size={17} /></span>
              <strong>{myStats.updatesCount}</strong>
              <small>{plural(myStats.updatesCount, 'отчёт', 'отчёта', 'отчётов')}</small>
            </div>
            <div className="mini-stat">
              <span className="mini-stat__icon"><Users size={17} /></span>
              <strong>{myStats.reactionsReceived}</strong>
              <small>{plural(myStats.reactionsReceived, 'поддержка', 'поддержки', 'поддержек')}</small>
            </div>
            <div className="mini-stat">
              <span className="mini-stat__icon"><Flag size={17} /></span>
              <strong>{formatPercent(progress)}</strong>
              <small>средний прогресс</small>
            </div>
          </div>
          <BadgesRow badges={myStats.badges} />
        </div>

        <div className="home-hero__runner">
          <div className="runner-spotlight">
            <div className="runner-spotlight__head">
              <Avatar name={me.fullName} photoUrl={me.photoUrl} size="lg" ring />
              <div>
                <strong>{me.fullName}</strong>
                <small>{me.position || 'Участник забега'}</small>
              </div>
              <span className="runner-spotlight__pct">{formatPercent(progress)}</span>
            </div>
            <div
              className="runner-spotlight__track"
              style={{ '--runner-progress': progress } as React.CSSProperties}
              aria-label={`Ваш прогресс ${formatPercent(progress)}`}
            >
              <span className="runner-spotlight__fill" />
              <span className="runner-spotlight__tick" style={{ left: '25%' }} />
              <span className="runner-spotlight__tick" style={{ left: '50%' }} />
              <span className="runner-spotlight__tick" style={{ left: '75%' }} />
              <span className="runner-spotlight__runner">
                <Avatar name={me.fullName} photoUrl={me.photoUrl} size="sm" />
              </span>
              <span className="runner-spotlight__finish">🏁</span>
            </div>
            <div className="runner-spotlight__foot">
              <span>{progressWord(progress)}</span>
              {myStats.streakWeeks > 0 && (
                <span className="streak-pill">🔥 серия {myStats.streakWeeks} {plural(myStats.streakWeeks, 'неделя', 'недели', 'недель')}</span>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="home-grid">
        <div className="home-main">
          <div className="section-head">
            <div>
              <span className="eyebrow">Цели на {settings.seasonYear}</span>
              <h2>Мои цели</h2>
            </div>
            <span className="section-head__note">
              {myGoals.length} из {settings.maxGoalsPerUser} целей
            </span>
          </div>

          {myGoals.length === 0 ? (
            <EmptyState
              emoji="🎯"
              title="Пока ни одной цели"
              text="Самое время поставить первую цель на 2027 год. Можно выбрать число, километры или чек-лист этапов."
              action={
                <button type="button" className="btn btn--primary" onClick={openCreate} disabled={finaleMode}>
                  <Plus size={16} /> Поставить первую цель
                </button>
              }
            />
          ) : (
            <div className="goals-grid">
              {myGoals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  variant="own"
                  finaleMode={finaleMode}
                  onReport={setReportGoal}
                  onEdit={openEdit}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="home-aside">
          <section className="card team-card">
            <div className="card-head">
              <span className="eyebrow"><Flag size={13} /> Командная цель</span>
              <Link to="/stadium" className="card-link">Дорожка <ArrowRight size={14} /></Link>
            </div>
            <div className="team-card__numbers">
              <strong>{formatNumber(team.completedGoals)}</strong>
              <span>из {formatNumber(team.teamGoal)} завершённых целей</span>
            </div>
            <ProgressBar value={teamRatio} />
            <p className="team-card__hint">
              {team.completedGoals >= team.teamGoal
                ? 'Команда дошла до цели — невероятно! 🏆'
                : `Ещё ${formatNumber(Math.max(0, team.teamGoal - team.completedGoals))} — и команда зажжёт финишные огни.`}
            </p>
            <div className="team-card__stats">
              <span><b>{team.totalGoals}</b> всего целей</span>
              <span><b>{team.totalUpdates}</b> отчётов</span>
              <span><b>{team.totalReactions}</b> поддержек</span>
            </div>
          </section>

          <section className="card leaders-card">
            <div className="card-head">
              <span className="eyebrow"><Trophy size={13} /> Лидеры забега</span>
              <Link to="/stadium" className="card-link">Все <ArrowRight size={14} /></Link>
            </div>
            <div className="leaders-list">
              {leaders.map((runner, index) => (
                <Link key={runner.id} to={`/profile/${runner.id}`} className="leader-row">
                  <span className={`leader-row__rank leader-row__rank--${index + 1}`}>
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                  </span>
                  <Avatar name={runner.fullName} photoUrl={runner.photoUrl} size="sm" />
                  <span className="leader-row__who">
                    <strong>{runner.fullName}</strong>
                    <small>{runner.goalsCompleted} из {runner.goalsTotal} целей</small>
                  </span>
                  <strong className="leader-row__pct">{formatPercent(runner.avgProgress)}</strong>
                </Link>
              ))}
            </div>
          </section>

          <section className="card recent-card">
            <div className="card-head">
              <span className="eyebrow"><Sparkles size={13} /> На дорожке</span>
              <Link to="/feed" className="card-link">Лента <ArrowRight size={14} /></Link>
            </div>
            {recentUpdates.length === 0 ? (
              <p className="recent-card__empty">
                Пока тихо. Сделайте первый шаг — ваш отчёт появится здесь!
              </p>
            ) : (
              <div className="recent-list">
                {recentUpdates.slice(0, 4).map((update) => (
                  <Link key={update.id} to="/feed" className="recent-row">
                    <Avatar name={update.employeeName} photoUrl={update.employeePhotoUrl} size="xs" />
                    <span className="recent-row__body">
                      <strong>{update.employeeName}</strong>
                      <small>{update.goalTitle}</small>
                    </span>
                    <span className="recent-row__pct">
                      {update.progress >= 1 ? '🏁' : formatPercent(update.progress)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="card calendar-card">
            <span className="eyebrow"><CalendarClock size={13} /> Финал забега</span>
            <strong>{formatDateShort(settings.finaleAt)}</strong>
            <small>Подведите итоги года и отпразднуйте личные рекорды вместе.</small>
          </section>
        </aside>
      </div>

      <GoalFormModal
        open={goalModal.open}
        mode={goalModal.mode}
        goal={goalModal.goal}
        onClose={() => setGoalModal((current) => ({ ...current, open: false }))}
        onSubmit={handleGoalSubmit}
      />
      <ReportProgressModal
        open={Boolean(reportGoal)}
        goal={reportGoal}
        onClose={() => setReportGoal(null)}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить цель?"
        message={
          deleteTarget
            ? `Цель «${deleteTarget.title}» и все отчёты по ней будут удалены. Это действие нельзя отменить.`
            : ''
        }
        confirmLabel="Удалить"
        danger
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
      <EditProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}

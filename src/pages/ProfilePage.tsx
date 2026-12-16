import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Flame,
  MessageCircleHeart,
  Route,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { BadgesRow } from '../components/BadgesRow';
import { EditProfileModal } from '../components/EditProfileModal';
import { EmptyState } from '../components/EmptyState';
import { GoalCard } from '../components/GoalCard';
import { PageLoader } from '../components/LoadingScreen';
import { UpdateCard } from '../components/UpdateCard';
import { useApp } from '../context/AppContext';
import {
  formatPercent,
  getErrorMessage,
  plural,
  progressWord,
} from '../lib/format';
import type {
  ProfileData,
  ReactionKind,
  ReactionToggleResult,
} from '../types';

export function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { api, state, toggleReaction } = useApp();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const viewerId = state?.me.id ?? null;
  const profileId = id ?? '';

  const loadProfile = useCallback(
    async (silent = false) => {
      if (!profileId) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const next = await api.getProfile(profileId, viewerId);
        setProfile(next);
      } catch (err) {
        if (!silent) setError(getErrorMessage(err));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [api, profileId, viewerId],
  );

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleReact = async (
    updateId: string,
    kind: ReactionKind,
  ): Promise<ReactionToggleResult> => {
    const result = await toggleReaction(updateId, kind);
    setProfile((current) => {
      if (!current) return current;
      const delta = result.active ? 1 : -1;
      return {
        ...current,
        updates: current.updates.map((item) =>
          item.id === updateId ? result.update : item,
        ),
        stats: {
          ...current.stats,
          reactionsReceived: Math.max(0, current.stats.reactionsReceived + delta),
        },
      };
    });
    return result;
  };

  if (!state) return null;

  if (loading) {
    return (
      <div className="page-wrap">
        <PageLoader label="Открываем профиль бегуна…" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="page-wrap">
        <Link to="/stadium" className="back-link"><ArrowLeft size={15} /> Большая дорожка</Link>
        <EmptyState
          emoji="🧭"
          title="Профиль не найден"
          text={error ?? 'Возможно, бегун ещё не вышел на старт.'}
          action={<Link to="/" className="btn btn--primary">На мою дорожку</Link>}
        />
      </div>
    );
  }

  const { employee, stats, goals, updates } = profile;
  const isSelf = employee.id === state.me.id;
  const progress = Math.min(1, Math.max(0, stats.avgProgress));

  return (
    <div className="page-wrap profile-page">
      <Link to="/stadium" className="back-link"><ArrowLeft size={15} /> Большая дорожка</Link>

      <section className="profile-hero card">
        <div className="profile-hero__top">
          <div className="profile-hero__who">
            <Avatar name={employee.fullName} photoUrl={employee.photoUrl} size="2xl" ring />
            <div>
              <span className="eyebrow"><Sparkles size={13} /> Бегун {state.settings.seasonYear}</span>
              <h1>{employee.fullName}</h1>
              <p className="profile-hero__position">{employee.position || 'Участник забега'}</p>
              {employee.about && <p className="profile-hero__about">«{employee.about}»</p>}
            </div>
          </div>
          <div className="profile-hero__actions">
            {isSelf && (
              <>
                <Link to="/" className="btn btn--primary btn--sm">
                  <Route size={15} /> Управлять целями
                </Link>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setProfileOpen(true)}>
                  Редактировать профиль
                </button>
              </>
            )}
          </div>
        </div>

        <div className="profile-hero__track">
          <div className="profile-hero__track-head">
            <span><TrendingUp size={15} /> Прогресс: {progressWord(progress)}</span>
            <strong>{formatPercent(progress)}</strong>
          </div>
          <div
            className="runner-spotlight__track runner-spotlight__track--profile"
            style={{ '--runner-progress': progress } as React.CSSProperties}
          >
            <span className="runner-spotlight__fill" />
            <span className="runner-spotlight__tick" style={{ left: '25%' }} />
            <span className="runner-spotlight__tick" style={{ left: '50%' }} />
            <span className="runner-spotlight__tick" style={{ left: '75%' }} />
            <span className="runner-spotlight__runner">
              <Avatar name={employee.fullName} photoUrl={employee.photoUrl} size="sm" />
            </span>
            <span className="runner-spotlight__finish">🏁</span>
          </div>
        </div>

        <div className="profile-stats">
          <div className="mini-stat">
            <span className="mini-stat__icon"><Target size={17} /></span>
            <strong>{stats.goalsCompleted} / {stats.goalsTotal}</strong>
            <small>целей закрыто</small>
          </div>
          <div className="mini-stat">
            <span className="mini-stat__icon"><TrendingUp size={17} /></span>
            <strong>{formatPercent(stats.progressProfessional)}</strong>
            <small>проф. прогресс</small>
          </div>
          <div className="mini-stat">
            <span className="mini-stat__icon"><Sparkles size={17} /></span>
            <strong>{formatPercent(stats.progressPersonal)}</strong>
            <small>личный прогресс</small>
          </div>
          <div className="mini-stat">
            <span className="mini-stat__icon"><MessageCircleHeart size={17} /></span>
            <strong>{stats.reactionsReceived}</strong>
            <small>{plural(stats.reactionsReceived, 'поддержка', 'поддержки', 'поддержек')}</small>
          </div>
          <div className="mini-stat">
            <span className="mini-stat__icon"><Flame size={17} /></span>
            <strong>{stats.streakWeeks}</strong>
            <small>{plural(stats.streakWeeks, 'неделя', 'недели', 'недель')} подряд</small>
          </div>
          <div className="mini-stat">
            <span className="mini-stat__icon"><CalendarDays size={17} /></span>
            <strong>{stats.updatesCount}</strong>
            <small>{plural(stats.updatesCount, 'отчёт', 'отчёта', 'отчётов')}</small>
          </div>
        </div>

        <BadgesRow badges={stats.badges} />
      </section>

      <div className="profile-grid">
        <div className="profile-main">
          <div className="section-head">
            <div>
              <span className="eyebrow">Дистанции</span>
              <h2>Цели</h2>
            </div>
            <span className="section-head__note">{goals.length} {plural(goals.length, 'цель', 'цели', 'целей')}</span>
          </div>
          {goals.length === 0 ? (
            <EmptyState
              emoji="🎯"
              title="Целей пока нет"
              text={isSelf ? 'Самое время поставить первую цель на год.' : 'Бегун ещё не выбрал цели — пожелайте удачи!'}
              action={isSelf ? <Link to="/" className="btn btn--primary">Поставить цель</Link> : undefined}
            />
          ) : (
            <div className="goals-grid goals-grid--profile">
              {goals.map((goal) => (
                <GoalCard key={goal.id} goal={goal} variant="public" />
              ))}
            </div>
          )}

          <div className="section-head profile-updates-head">
            <div>
              <span className="eyebrow">Хроника</span>
              <h2>Отчёты и шаги</h2>
            </div>
            <span className="section-head__note">{updates.length} {plural(updates.length, 'запись', 'записи', 'записей')}</span>
          </div>
          {updates.length === 0 ? (
            <EmptyState
              emoji="👟"
              title="Отчётов пока нет"
              text="Как только появится первый шаг — он появится здесь."
            />
          ) : (
            <div className="updates-grid updates-grid--single">
              {updates.map((update) => (
                <UpdateCard
                  key={update.id}
                  update={update}
                  viewerId={state.me.id}
                  onReact={handleReact}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="profile-aside">
          <section className="card badges-card">
            <span className="eyebrow"><Sparkles size={13} /> Достижения</span>
            <p className="badges-card__hint">Бейджи открываются по мере движения к целям.</p>
            <BadgesRow badges={stats.badges} showLocked size="sm" />
          </section>
          <section className="card profile-note-card">
            <strong>Как читать прогресс?</strong>
            <p>
              Средний прогресс — это среднее по всем целям бегуна. Закрытая цель добавляет 100%,
              а каждый отчёт приближает следующую.
            </p>
          </section>
        </aside>
      </div>

      <EditProfileModal open={profileOpen} onClose={() => { setProfileOpen(false); void loadProfile(true); }} />
    </div>
  );
}

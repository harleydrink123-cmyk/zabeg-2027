import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Flag,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { AppBackground } from '../components/AppBackground';
import { Avatar } from '../components/Avatar';
import { Countdown } from '../components/Countdown';
import { EmptyState } from '../components/EmptyState';
import { HeroTrack } from '../components/HeroTrack';
import { LoadingScreen } from '../components/LoadingScreen';
import { Logo } from '../components/Logo';
import { ProgressBar } from '../components/GoalCard';
import { UpdateCard } from '../components/UpdateCard';
import { IS_DEMO } from '../config';
import { useApp } from '../context/AppContext';
import { formatNumber, formatPercent, getErrorMessage } from '../lib/format';
import type { PublicEmployee, Runner } from '../types';

function runnerStatsMap(runners: Runner[]): Map<string, Runner> {
  return new Map(runners.map((runner) => [runner.id, runner]));
}

export function WelcomePage() {
  const { bootstrap, error, refreshBootstrap, login, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);

  const statsMap = useMemo(
    () => runnerStatsMap(bootstrap?.runners ?? []),
    [bootstrap],
  );

  const employees = useMemo(() => {
    const list = bootstrap?.employees ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.fullName.toLowerCase().includes(q) ||
        item.position.toLowerCase().includes(q),
    );
  }, [bootstrap, query]);

  if (!bootstrap) {
    if (error) {
      return (
        <div className="app-shell app-shell--welcome">
          <AppBackground />
          <div className="welcome-error">
            <Logo />
            <div className="card welcome-error__card">
              <h2>Не удалось загрузить забег</h2>
              <p>{error}</p>
              <button type="button" className="btn btn--primary" onClick={() => void refreshBootstrap()}>
                Попробовать ещё раз
              </button>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="app-shell app-shell--welcome">
        <AppBackground />
        <LoadingScreen />
      </div>
    );
  }

  const { settings, runners } = bootstrap;
  const teamRatio =
    settings.teamGoal > 0 ? Math.min(1, bootstrap.completedGoals / settings.teamGoal) : 0;

  const handleLogin = async (employee: PublicEmployee) => {
    if (pendingId) return;
    setPendingId(employee.id);
    try {
      await login(employee);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="app-shell app-shell--welcome">
      <AppBackground />
      <div className="welcome">
        <header className="welcome__topbar">
          <Logo />
          <div className="welcome__topbar-actions">
            {IS_DEMO && <span className="demo-badge" title="Демо-режим: данные только в этом браузере">Демо</span>}
            <Link to="/admin" className="btn btn--ghost btn--sm">Админка</Link>
          </div>
        </header>

        <section className="welcome-hero">
          <div className="welcome-hero__copy">
            <span className="eyebrow">
              <Sparkles size={14} /> Новый год · {settings.seasonYear}
            </span>
            <h1>
              {settings.eventTitle.split(' ').map((word, index) =>
                index === 0 ? <span key={index}>{word} </span> : <em key={index}>{word} </em>,
              )}
            </h1>
            <p className="welcome-hero__lead">
              {settings.eventTagline}. Ставьте цели на год — профессиональные и личные,
              отмечайте каждый шаг, а бегунок на общей дорожке покажет, как вы приближаетесь к финишу.
            </p>

            <div className="welcome-hero__stats">
              <span><Users size={16} /> <b>{formatNumber(bootstrap.totalEmployees)}</b> бегунов</span>
              <span><Target size={16} /> <b>{formatNumber(bootstrap.totalGoals)}</b> целей</span>
              <span><Trophy size={16} /> <b>{formatNumber(bootstrap.completedGoals)}</b> финишей</span>
              <span><TrendingUp size={16} /> <b>{formatNumber(bootstrap.totalUpdates)}</b> шагов</span>
            </div>

            <div className="welcome-hero__actions">
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={() => document.getElementById('pick')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Выбрать себя <ArrowRight size={18} />
              </button>
              <span className="welcome-hero__hint">
                <CalendarClock size={15} /> Финал — {settings.finaleAt ? new Date(settings.finaleAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : 'в конце года'}
              </span>
            </div>

            <div className="welcome-countdown">
              <Countdown target={settings.finaleAt} />
            </div>
          </div>

          <div className="welcome-hero__visual">
            <HeroTrack runners={runners} />
            <div className="welcome-team-mini">
              <div className="welcome-team-mini__top">
                <span><Flag size={15} /> Командная цель</span>
                <strong>{bootstrap.completedGoals} / {settings.teamGoal}</strong>
              </div>
              <ProgressBar value={teamRatio} />
              <small>завершённых целей команды</small>
            </div>
          </div>
        </section>

        <section className="welcome-how">
          <div className="welcome-steps">
            <article className="welcome-step">
              <span className="welcome-step__num">01</span>
              <h3>Выберите себя</h3>
              <p>Найдите своё имя в списке коллег и подтвердите вход — профили создаёт администратор.</p>
            </article>
            <article className="welcome-step">
              <span className="welcome-step__num">02</span>
              <h3>Поставьте цели</h3>
              <p>Профессиональные и личные: числа, книги, километры, этапы — что угодно, что важно именно вам.</p>
            </article>
            <article className="welcome-step">
              <span className="welcome-step__num">03</span>
              <h3>Отчитывайтесь и болейте</h3>
              <p>Каждый отчёт двигает бегунка вперёд, а коллеги поддерживают огоньками и реакциями.</p>
            </article>
          </div>
        </section>

        <section className="welcome-pick" id="pick">
          <div className="welcome-pick__head">
            <div>
              <span className="eyebrow">Стартовая линия</span>
              <h2>Кто вы на этой дорожке?</h2>
              <p>Выберите своё имя — система запомнит вас на этом устройстве.</p>
            </div>
            <label className="search-field welcome-pick__search">
              <Search size={16} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Найти своё имя"
                aria-label="Найти сотрудника"
              />
            </label>
          </div>

          {employees.length === 0 ? (
            <EmptyState
              emoji="🔎"
              title="Никого не нашли"
              text="Попробуйте изменить запрос или проверьте раскладку."
            />
          ) : (
            <div className="pick-grid">
              {employees.map((employee) => {
                const runner = statsMap.get(employee.id);
                const percent = runner ? formatPercent(runner.avgProgress) : '0%';
                const pending = pendingId === employee.id;
                return (
                  <button
                    key={employee.id}
                    type="button"
                    className="pick-card"
                    onClick={() => void handleLogin(employee)}
                    disabled={pendingId !== null}
                  >
                    <Avatar name={employee.fullName} photoUrl={employee.photoUrl} size="lg" />
                    <span className="pick-card__body">
                      <strong>{employee.fullName}</strong>
                      <small>{employee.position || 'Участник забега'}</small>
                      <span className="pick-card__meta">
                        {runner?.goalsTotal ? (
                          <>
                            {runner.goalsCompleted}/{runner.goalsTotal} целей · {percent}
                          </>
                        ) : (
                          'Ещё без целей'
                        )}
                      </span>
                      <ProgressBar value={runner?.avgProgress ?? 0} className="pick-card__bar" />
                    </span>
                    <span className="pick-card__arrow" aria-hidden="true">
                      {pending ? '…' : <ArrowRight size={17} />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {bootstrap.recentUpdates.length > 0 && (
          <section className="welcome-recent">
            <div className="section-head">
              <div>
                <span className="eyebrow">Живая лента</span>
                <h2>Последние шаги на дорожке</h2>
              </div>
            </div>
            <div className="updates-grid">
              {bootstrap.recentUpdates.slice(0, 3).map((update) => (
                <UpdateCard key={update.id} update={update} viewerId="" />
              ))}
            </div>
          </section>
        )}

        <footer className="welcome-footer">
          <Logo compact />
          <span>Забег {settings.seasonYear} · год личных рекордов</span>
          <Link to="/admin" className="welcome-footer__link">Для администратора</Link>
        </footer>
      </div>
    </div>
  );
}

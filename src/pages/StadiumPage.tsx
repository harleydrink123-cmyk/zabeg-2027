import { useMemo, useState } from 'react';
import { Flame, Search, Users } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { StadiumTrack, type StadiumMetric } from '../components/StadiumTrack';
import { useApp } from '../context/AppContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { formatNumber, formatPercent } from '../lib/format';
import { cn } from '../lib/format';

const METRICS: Array<{ id: StadiumMetric; label: string; hint: string }> = [
  { id: 'avgProgress', label: 'Все цели', hint: 'Средний прогресс по всем целям' },
  { id: 'progressProfessional', label: 'Профессиональные', hint: 'Карьера, обучение и финансы' },
  { id: 'progressPersonal', label: 'Личные', hint: 'Здоровье, хобби и личное' },
];

export function StadiumPage() {
  const { state } = useApp();
  const [metric, setMetric] = useState<StadiumMetric>('avgProgress');
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 200);

  const filtered = useMemo(() => {
    const runners = state?.runners ?? [];
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return runners;
    return runners.filter(
      (runner) =>
        runner.fullName.toLowerCase().includes(q) ||
        runner.position.toLowerCase().includes(q),
    );
  }, [state, debouncedQuery]);

  if (!state) return null;
  const runners = state.runners;
  const activeRunners = runners.filter((runner) => runner.goalsTotal > 0).length;
  const average =
    runners.length > 0
      ? runners.reduce((sum, runner) => sum + runner.avgProgress, 0) / runners.length
      : 0;
  const best = runners.reduce((max, runner) => Math.max(max, runner.avgProgress), 0);

  return (
    <div className="page-wrap stadium-page">
      <section className="page-hero">
        <div>
          <span className="eyebrow"><Users size={14} /> Большая дорожка</span>
          <h1>Кто где в забеге</h1>
          <p>
            Позиция бегунка на дорожке — его средний прогресс по целям. Чем ближе к финишному флажку,
            тем больше шагов сделано. Нажмите на бегуна, чтобы открыть профиль и поддержать его.
          </p>
        </div>
        <div className="stadium-hero-stats">
          <div><strong>{formatNumber(activeRunners)}</strong><span>в забеге</span></div>
          <div><strong>{formatNumber(state.team.completedGoals)}</strong><span>финишей</span></div>
          <div><strong>{formatPercent(average)}</strong><span>средний темп</span></div>
          <div><strong>{formatPercent(best)}</strong><span>лучший результат</span></div>
        </div>
      </section>

      <div className="stadium-controls card">
        <div className="chips" role="tablist" aria-label="Подсчёт прогресса">
          {METRICS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={metric === item.id}
              className={cn('chip', metric === item.id && 'chip--active')}
              onClick={() => setMetric(item.id)}
              title={item.hint}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="search-field stadium-controls__search">
          <Search size={16} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Найти бегуна"
            aria-label="Найти бегуна"
          />
        </label>
      </div>

      <div className="stadium-legend">
        <span><i className="legend-dot legend-dot--runner" /> бегунок — ваш прогресс</span>
        <span><i className="legend-dot legend-dot--finish" /> 🏁 финиш — 100%</span>
        <span><Flame size={13} /> — серия недель с отчётами</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          emoji="🏟️"
          title="На дорожке пока никого"
          text="Попробуйте изменить запрос или сбросить фильтр."
        />
      ) : (
        <StadiumTrack runners={filtered} metric={metric} meId={state.me.id} />
      )}
    </div>
  );
}

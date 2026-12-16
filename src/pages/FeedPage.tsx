import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Rss } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/LoadingScreen';
import { UpdateCard } from '../components/UpdateCard';
import { CATEGORIES } from '../data/categories';
import { useApp } from '../context/AppContext';
import { cn, getErrorMessage, plural } from '../lib/format';
import type { FeedFilter, GoalUpdate, ReactionKind, ReactionToggleResult } from '../types';

const FILTERS: Array<{ id: FeedFilter; label: string }> = [
  { id: 'all', label: 'Все шаги' },
  { id: 'finishes', label: '🏁 Финиши' },
  { id: 'professional', label: 'Профессиональные' },
  { id: 'personal', label: 'Личные' },
  ...CATEGORIES.filter((item) => item.id !== 'personal').map((item) => ({
    id: item.id as FeedFilter,
    label: `${item.emoji} ${item.label}`,
  })),
];

const PAGE_SIZE = 10;

export function FeedPage() {
  const { api, state, toggleReaction, showToast } = useApp();
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [items, setItems] = useState<GoalUpdate[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const employeeId = state?.me.id ?? null;

  const loadPage = useCallback(
    async (offset: number, replace: boolean) => {
      if (!employeeId) return;
      if (replace) {
        setLoading(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }
      try {
        const result = await api.getFeed(employeeId, {
          limit: PAGE_SIZE,
          offset,
          filter,
        });
        setItems((current) => (replace ? result.items : [...current, ...result.items]));
        setTotal(result.total);
        setHasMore(result.hasMore);
      } catch (err) {
        const message = getErrorMessage(err);
        if (replace) setError(message);
        else showToast(message, 'error');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [api, employeeId, filter, showToast],
  );

  useEffect(() => {
    let cancelled = false;
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    api
      .getFeed(employeeId, { limit: PAGE_SIZE, offset: 0, filter })
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
        setHasMore(result.hasMore);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, employeeId, filter]);

  const handleReact = async (
    updateId: string,
    kind: ReactionKind,
  ): Promise<ReactionToggleResult> => {
    const result = await toggleReaction(updateId, kind);
    setItems((current) =>
      current.map((item) => (item.id === updateId ? result.update : item)),
    );
    return result;
  };

  if (!state) return null;

  return (
    <div className="page-wrap feed-page">
      <section className="page-hero page-hero--compact">
        <div>
          <span className="eyebrow"><Rss size={14} /> Лента успехов</span>
          <h1>Шаги коллег</h1>
          <p>
            Здесь появляются отчёты о прогрессе и финиши. Поддержите коллег реакцией — это лучший способ
            сказать «ты молодец» на длинной дистанции.
          </p>
        </div>
        <div className="feed-total">
          <strong>{total}</strong>
          <span>{plural(total, 'отчёт', 'отчёта', 'отчётов')}</span>
        </div>
      </section>

      <div className="feed-controls card">
        <div className="chips chips--scroll" role="tablist" aria-label="Фильтр ленты">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={cn('chip', filter === item.id && 'chip--active')}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => void loadPage(0, true)}
          disabled={loading}
          title="Обновить ленту"
        >
          <RefreshCw size={14} className={loading ? 'spin' : undefined} /> Обновить
        </button>
      </div>

      {loading ? (
        <PageLoader label="Собираем свежие шаги…" />
      ) : error ? (
        <EmptyState
          emoji="📡"
          title="Не удалось загрузить ленту"
          text={error}
          action={
            <button type="button" className="btn btn--primary" onClick={() => void loadPage(0, true)}>
              Попробовать ещё раз
            </button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          emoji="🌱"
          title="Здесь пока тихо"
          text="В этой подборке ещё нет отчётов. Загляните позже или выберите другой фильтр."
        />
      ) : (
        <>
          <div className="updates-grid">
            {items.map((update) => (
              <UpdateCard
                key={update.id}
                update={update}
                viewerId={state.me.id}
                onReact={handleReact}
              />
            ))}
          </div>
          {hasMore && (
            <div className="feed-more">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => void loadPage(items.length, false)}
                disabled={loadingMore}
              >
                {loadingMore ? 'Загружаем…' : 'Показать ещё'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

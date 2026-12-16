import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_MAP } from '../data/categories';
import { MOOD_MAP, REACTIONS } from '../data/moods';
import { useApp } from '../context/AppContext';
import { cn, formatPercent, formatRelative, getErrorMessage } from '../lib/format';
import type { GoalUpdate, ReactionKind, ReactionToggleResult } from '../types';
import { Avatar } from './Avatar';
import { CategoryBadge } from './CategoryBadge';

export function UpdateCard({
  update,
  viewerId,
  onReact,
}: {
  update: GoalUpdate;
  viewerId: string;
  onReact?: (updateId: string, kind: ReactionKind) => Promise<ReactionToggleResult | void>;
}) {
  const { showToast } = useApp();
  const [busyKind, setBusyKind] = useState<ReactionKind | null>(null);
  const isOwn = update.employeeId === viewerId;
  const mood = MOOD_MAP[update.mood] ?? MOOD_MAP.fire;
  const category = CATEGORY_MAP[update.category] ?? CATEGORY_MAP.personal;
  const finished = update.progress >= 1;

  const handleReaction = async (kind: ReactionKind) => {
    if (isOwn || !onReact || busyKind) return;
    setBusyKind(kind);
    try {
      await onReact(update.id, kind);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyKind(null);
    }
  };

  return (
    <article
      className={cn('update-card', finished && 'update-card--finished')}
      style={{ '--goal-color': category.color } as CSSProperties}
    >
      <header className="update-card__head">
        <Link to={`/profile/${update.employeeId}`} className="update-card__author">
          <Avatar name={update.employeeName} photoUrl={update.employeePhotoUrl} size="md" />
          <span>
            <strong>{update.employeeName}</strong>
            <small>{update.employeePosition || 'Участник забега'}</small>
          </span>
        </Link>
        <div className="update-card__meta">
          <CategoryBadge category={update.category} size="sm" />
          <time dateTime={update.createdAt}>{formatRelative(update.createdAt)}</time>
        </div>
      </header>

      <div className="update-card__body">
        <div className="update-card__goal">
          <span className="update-card__goal-label">Цель</span>
          <strong>{update.goalTitle}</strong>
        </div>
        <div className={cn('update-card__progress', finished && 'update-card__progress--done')}>
          {finished && <span aria-hidden="true">🏁</span>}
          <strong>{formatPercent(update.progress)}</strong>
        </div>
      </div>

      {update.note && <p className="update-card__note">«{update.note}»</p>}

      <footer className="update-card__footer">
        <span className="update-card__mood" title={mood.label}>
          <span aria-hidden="true">{mood.emoji}</span>
          {mood.label}
        </span>
        <div className="reactions" aria-label="Поддержать коллегу">
          {REACTIONS.map((reaction) => {
            const count = update.reactions[reaction.id] ?? 0;
            const active = update.myReactions.includes(reaction.id);
            return (
              <button
                key={reaction.id}
                type="button"
                className={cn('reaction-btn', active && 'reaction-btn--active')}
                onClick={() => void handleReaction(reaction.id)}
                disabled={isOwn || !onReact || busyKind !== null}
                aria-pressed={active}
                title={
                  isOwn
                    ? 'Свой отчёт поддерживать нельзя'
                    : `Поддержать: ${reaction.label}`
                }
              >
                <span aria-hidden="true">{reaction.emoji}</span>
                {count > 0 && <b>{count}</b>}
              </button>
            );
          })}
        </div>
      </footer>
    </article>
  );
}

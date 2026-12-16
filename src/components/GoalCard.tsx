import type { CSSProperties } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import {
  cn,
  formatDateShort,
  formatGoalValue,
  formatPercent,
  todayIso,
} from '../lib/format';
import type { Goal } from '../types';
import { CategoryBadge } from './CategoryBadge';

export function ProgressBar({
  value,
  className,
  color,
}: {
  value: number;
  className?: string;
  color?: string;
}) {
  return (
    <div className={cn('progress', className)} aria-hidden="true">
      <span
        className="progress__fill"
        style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color }}
      />
    </div>
  );
}

export function GoalCard({
  goal,
  variant = 'own',
  finaleMode = false,
  onReport,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  variant?: 'own' | 'public';
  finaleMode?: boolean;
  onReport?: (goal: Goal) => void;
  onEdit?: (goal: Goal) => void;
  onDelete?: (goal: Goal) => void;
}) {
  const category = CATEGORY_MAP[goal.category];
  const percent = formatPercent(goal.progress);
  const overdue =
    Boolean(goal.dueDate) &&
    !goal.isCompleted &&
    (goal.dueDate ?? '') < todayIso();
  const doneSteps = goal.steps.filter((step) => step.done).length;

  return (
    <article
      className={cn('goal-card', goal.isCompleted && 'goal-card--done')}
      style={{ '--goal-color': category.color } as CSSProperties}
    >
      <div className="goal-card__top">
        <CategoryBadge category={goal.category} size="sm" />
        <div className="goal-card__top-right">
          {goal.dueDate && (
            <span className={cn('goal-card__due', overdue && 'goal-card__due--overdue')}>
              <CalendarDays size={13} />
              {overdue ? 'срок прошёл · ' : 'до '}
              {formatDateShort(goal.dueDate)}
            </span>
          )}
          {goal.isCompleted && <span className="goal-card__finished">🏁 Финиш</span>}
        </div>
      </div>

      <div className="goal-card__main">
        <div className="goal-card__content">
          <h3>{goal.title}</h3>
          {goal.description && <p>{goal.description}</p>}
          {goal.kind === 'numeric' ? (
            <div className="goal-card__value">
              <strong>{formatGoalValue(goal.currentValue)}</strong>
              <span>
                из {formatGoalValue(goal.targetValue)} {goal.unit}
              </span>
            </div>
          ) : (
            <div className="goal-card__value goal-card__value--steps">
              <strong>{doneSteps}</strong>
              <span>из {goal.steps.length} этапов пройдено</span>
            </div>
          )}
        </div>
        <div
          className="goal-ring"
          style={
            {
              '--ring-progress': `${Math.round(goal.progress * 360)}deg`,
              '--goal-color': category.color,
            } as CSSProperties
          }
          aria-label={`Прогресс ${percent}`}
        >
          <span>{percent}</span>
        </div>
      </div>

      <ProgressBar value={goal.progress} className="goal-card__bar" />

      {goal.kind === 'checklist' && goal.steps.length > 0 && (
        <ul className="goal-steps">
          {goal.steps.map((step) => (
            <li key={step.id} className={cn('goal-step', step.done && 'goal-step--done')}>
              {step.done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
              <span>{step.text}</span>
            </li>
          ))}
        </ul>
      )}

      {variant === 'own' && (
        <div className="goal-card__footer">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => onReport?.(goal)}
            disabled={finaleMode}
            title={finaleMode ? 'Забег завершён' : undefined}
          >
            <TrendingUp size={15} />
            {goal.isCompleted ? 'Добавить отчёт' : 'Отметить прогресс'}
          </button>
          <div className="goal-card__actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => onEdit?.(goal)}
              disabled={finaleMode}
              title={finaleMode ? 'Забег завершён' : 'Редактировать цель'}
              aria-label="Редактировать цель"
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--danger"
              onClick={() => onDelete?.(goal)}
              disabled={finaleMode}
              title={finaleMode ? 'Забег завершён' : 'Удалить цель'}
              aria-label="Удалить цель"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

import { useEffect, useId, useState, type FormEvent } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Circle, Flag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_MAP } from '../data/categories';
import { MOODS } from '../data/moods';
import { cn, formatGoalValue, formatPercent, getErrorMessage } from '../lib/format';
import type { Goal, GoalStep, MoodId, ReportProgressInput } from '../types';
import { Modal } from './Modal';
import { ProgressBar } from './GoalCard';

function celebrate() {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  confetti({
    particleCount: 130,
    spread: 78,
    origin: { y: 0.62 },
    colors: ['#ffd166', '#ff6b35', '#5eead4', '#ffffff', '#ff8fab'],
  });
}

export function ReportProgressModal({
  open,
  goal,
  onClose,
}: {
  open: boolean;
  goal: Goal | null;
  onClose: () => void;
}) {
  const { reportProgress } = useApp();
  const fieldId = useId();
  const [valueStr, setValueStr] = useState('');
  const [steps, setSteps] = useState<GoalStep[]>([]);
  const [note, setNote] = useState('');
  const [mood, setMood] = useState<MoodId>('fire');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !goal) return;
    setValueStr(String(goal.currentValue));
    setSteps(goal.steps.map((step) => ({ ...step })));
    setNote('');
    setMood('fire');
    setError(null);
    setSaving(false);
  }, [open, goal]);

  if (!goal) {
    return <Modal open={open} onClose={onClose} title="Отчёт о прогрессе"><span /></Modal>;
  }

  const category = CATEGORY_MAP[goal.category];
  const numericValue = Number(valueStr.replace(',', '.'));
  const validNumber = Number.isFinite(numericValue);
  const nextProgress =
    goal.kind === 'numeric'
      ? validNumber && goal.targetValue > 0
        ? Math.min(1, Math.max(0, numericValue / goal.targetValue))
        : goal.progress
      : steps.length > 0
        ? steps.filter((step) => step.done).length / steps.length
        : 0;
  const progressChanged = Math.round(nextProgress * 10000) !== Math.round(goal.progress * 10000);
  const noteClean = note.trim();
  const canSubmit = (progressChanged || noteClean.length > 0) && !saving;
  const willComplete = nextProgress >= 1 && !goal.isCompleted;

  const toggleStep = (id: string) => {
    setSteps((current) =>
      current.map((step) => (step.id === id ? { ...step, done: !step.done } : step)),
    );
  };

  const bumpValue = (delta: number) => {
    const base = Number.isFinite(numericValue) ? numericValue : 0;
    const next = Math.min(goal.targetValue, Math.max(0, Math.round((base + delta) * 100) / 100));
    setValueStr(String(next));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setSaving(true);
    try {
      const input: ReportProgressInput =
        goal.kind === 'numeric'
          ? { currentValue: numericValue, note: noteClean, mood }
          : { steps: steps.map((step) => ({ ...step, text: step.text.trim() })), note: noteClean, mood };
      const result = await reportProgress(goal.id, input);
      if (result.completedNow) celebrate();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const doneSteps = steps.filter((step) => step.done).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Отчёт о прогрессе"
      subtitle={goal.title}
      wide
    >
      <form className="report-form" onSubmit={handleSubmit}>
        <div className="report-form__summary" style={{ '--goal-color': category.color } as React.CSSProperties}>
          <div className="report-form__summary-top">
            <span>
              {category.emoji} {category.label}
            </span>
            <strong>{formatPercent(nextProgress)}</strong>
          </div>
          <ProgressBar value={nextProgress} color={category.color} />
          <div className="report-form__summary-bottom">
            <span>Было: {formatPercent(goal.progress)}</span>
            <span>
              {goal.kind === 'numeric'
                ? `Цель: ${formatGoalValue(goal.targetValue)} ${goal.unit}`
                : `Этапов: ${doneSteps} из ${steps.length}`}
            </span>
          </div>
        </div>

        {goal.kind === 'numeric' ? (
          <div className="form-field">
            <label htmlFor={`${fieldId}-value`}>Сколько уже сделано</label>
            <div className="report-form__value-row">
              <input
                id={`${fieldId}-value`}
                className="input report-form__value-input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                max={goal.targetValue}
                value={valueStr}
                onChange={(event) => setValueStr(event.target.value)}
                autoFocus
              />
              <span className="report-form__unit">{goal.unit || 'ед.'}</span>
              <div className="report-form__quick">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => bumpValue(-1)}>
                  −1
                </button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => bumpValue(1)}>
                  +1
                </button>
                {goal.targetValue >= 5 && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => bumpValue(5)}>
                    +5
                  </button>
                )}
              </div>
            </div>
            <span className="form-hint">
              Цель — {formatGoalValue(goal.targetValue)} {goal.unit}
            </span>
          </div>
        ) : (
          <div className="form-field">
            <span className="form-label">Отметьте выполненные этапы</span>
            <div className="report-steps">
              {steps.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  className={cn('report-step', step.done && 'report-step--done')}
                  onClick={() => toggleStep(step.id)}
                  aria-pressed={step.done}
                >
                  {step.done ? <CheckCircle2 size={19} /> : <Circle size={19} />}
                  <span>{step.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="form-field">
          <label htmlFor={`${fieldId}-note`}>
            Комментарий для коллег <span className="form-hint">необязательно, если прогресс изменился</span>
          </label>
          <textarea
            id={`${fieldId}-note`}
            className="input textarea"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Что получилось? Чем особенно довольны?"
            rows={3}
            maxLength={500}
          />
          <span className="form-hint form-hint--right">{note.length}/500</span>
        </div>

        <div className="form-field">
          <span className="form-label">Настроение</span>
          <div className="mood-picker">
            {MOODS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn('mood-option', mood === item.id && 'mood-option--active')}
                onClick={() => setMood(item.id)}
              >
                <span aria-hidden="true">{item.emoji}</span>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {!progressChanged && noteClean.length === 0 && (
          <p className="form-hint form-hint--notice">
            Прогресс не изменился — добавьте комментарий, чтобы поделиться новостями.
          </p>
        )}

        {error && <div className="form-error" role="alert">{error}</div>}

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Отмена
          </button>
          <button type="submit" className={cn('btn', willComplete ? 'btn--finish' : 'btn--primary')} disabled={!canSubmit}>
            {willComplete ? (
              <>
                <Flag size={16} /> Закрыть цель 🏁
              </>
            ) : saving ? (
              'Сохраняем…'
            ) : (
              'Сохранить отчёт'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

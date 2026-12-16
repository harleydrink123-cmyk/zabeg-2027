import { useEffect, useId, useState, type FormEvent } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { cn, getErrorMessage, newId } from '../lib/format';
import type { CategoryId, Goal, GoalDraft, GoalKind, GoalStep } from '../types';
import { Modal } from './Modal';

interface GoalFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  goal?: Goal | null;
  onClose: () => void;
  onSubmit: (draft: GoalDraft) => Promise<void>;
}

export function GoalFormModal({
  open,
  mode,
  goal,
  onClose,
  onSubmit,
}: GoalFormModalProps) {
  const formId = useId();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryId>('career');
  const [kind, setKind] = useState<GoalKind>('numeric');
  const [targetStr, setTargetStr] = useState('');
  const [currentStr, setCurrentStr] = useState('');
  const [unit, setUnit] = useState('');
  const [steps, setSteps] = useState<GoalStep[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSaving(false);
    if (mode === 'edit' && goal) {
      setTitle(goal.title);
      setDescription(goal.description);
      setCategory(goal.category);
      setKind(goal.kind);
      setTargetStr(String(goal.targetValue));
      setCurrentStr(String(goal.currentValue));
      setUnit(goal.unit);
      setSteps(goal.steps.map((step) => ({ ...step })));
      setDueDate(goal.dueDate ?? '');
    } else {
      setTitle('');
      setDescription('');
      setCategory('career');
      setKind('numeric');
      setTargetStr('');
      setCurrentStr('0');
      setUnit('');
      setSteps([{ id: newId(), text: '', done: false }]);
      setDueDate('');
    }
  }, [open, mode, goal]);

  const addStep = () => {
    if (steps.length >= 20) return;
    setSteps((current) => [...current, { id: newId(), text: '', done: false }]);
  };

  const updateStep = (id: string, patch: Partial<GoalStep>) => {
    setSteps((current) =>
      current.map((step) => (step.id === id ? { ...step, ...patch } : step)),
    );
  };

  const removeStep = (id: string) => {
    setSteps((current) => current.filter((step) => step.id !== id));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const numericTarget = Number(targetStr.replace(',', '.'));
      const numericCurrent = Number((currentStr || '0').replace(',', '.'));
      const draft: GoalDraft = {
        title: title.trim(),
        description: description.trim(),
        category,
        kind,
        targetValue: kind === 'numeric' ? numericTarget : steps.length,
        currentValue: kind === 'numeric' ? numericCurrent : steps.filter((s) => s.done).length,
        unit: kind === 'numeric' ? unit.trim() : '',
        steps: kind === 'checklist' ? steps.map((step) => ({ ...step, text: step.text.trim() })) : [],
        dueDate: dueDate || null,
      };
      await onSubmit(draft);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const isEdit = mode === 'edit';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Редактировать цель' : 'Новая цель'}
      subtitle={
        isEdit
          ? 'Обновите описание, срок или целевое значение.'
          : 'Опишите, к чему хотите прийти в 2027 году.'
      }
      wide
    >
      <form className="goal-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor={`${formId}-title`}>Название цели</label>
          <input
            id={`${formId}-title`}
            className="input"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Например, прочитать 12 книг"
            maxLength={160}
            required
            autoFocus
          />
        </div>

        <div className="form-field">
          <label htmlFor={`${formId}-desc`}>Описание <span className="form-hint">необязательно</span></label>
          <textarea
            id={`${formId}-desc`}
            className="input textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Зачем эта цель и как вы будете к ней идти"
            rows={2}
            maxLength={500}
          />
        </div>

        <div className="form-field">
          <span className="form-label">Категория</span>
          <div className="category-picker">
            {CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn('category-option', category === item.id && 'category-option--active')}
                style={{ '--cat-color': item.color } as React.CSSProperties}
                onClick={() => setCategory(item.id)}
              >
                <span aria-hidden="true">{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {!isEdit && (
          <div className="form-field">
            <span className="form-label">Как измеряем прогресс</span>
            <div className="segmented">
              <button
                type="button"
                className={cn('segmented__item', kind === 'numeric' && 'segmented__item--active')}
                onClick={() => setKind('numeric')}
              >
                Числовая цель
                <small>например, 12 книг или 300 000 ₽</small>
              </button>
              <button
                type="button"
                className={cn('segmented__item', kind === 'checklist' && 'segmented__item--active')}
                onClick={() => setKind('checklist')}
              >
                Чек-лист этапов
                <small>например, шаги к освоению навыка</small>
              </button>
            </div>
          </div>
        )}

        {kind === 'numeric' ? (
          <div className="form-grid form-grid--3">
            <div className="form-field">
              <label htmlFor={`${formId}-target`}>Цель</label>
              <input
                id={`${formId}-target`}
                className="input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={targetStr}
                onChange={(event) => setTargetStr(event.target.value)}
                placeholder="12"
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor={`${formId}-current`}>Уже сделано</label>
              <input
                id={`${formId}-current`}
                className="input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={currentStr}
                onChange={(event) => setCurrentStr(event.target.value)}
                placeholder="0"
              />
            </div>
            <div className="form-field">
              <label htmlFor={`${formId}-unit`}>Единица</label>
              <input
                id={`${formId}-unit`}
                className="input"
                type="text"
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                placeholder="книг, км, ₽…"
                maxLength={30}
              />
            </div>
          </div>
        ) : (
          <div className="form-field">
            <span className="form-label">Этапы чек-листа</span>
            <div className="step-editor">
              {steps.map((step, index) => (
                <div className="step-editor__row" key={step.id}>
                  <button
                    type="button"
                    className="step-editor__check"
                    onClick={() => updateStep(step.id, { done: !step.done })}
                    title={step.done ? 'Этап выполнен' : 'Этап ещё не выполнен'}
                    aria-label={step.done ? 'Отметить невыполненным' : 'Отметить выполненным'}
                  >
                    {step.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </button>
                  <input
                    className="input"
                    type="text"
                    value={step.text}
                    onChange={(event) => updateStep(step.id, { text: event.target.value })}
                    placeholder={`Этап ${index + 1}`}
                    maxLength={160}
                    required
                  />
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    onClick={() => removeStep(step.id)}
                    disabled={steps.length <= 1}
                    aria-label="Удалить этап"
                    title="Удалить этап"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <div className="step-editor__footer">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={addStep}
                disabled={steps.length >= 20}
              >
                <Plus size={14} /> Добавить этап
              </button>
              <span className="form-hint">Отмечать выполненные этапы можно в отчёте о прогрессе</span>
            </div>
          </div>
        )}

        <div className="form-field form-field--narrow">
          <label htmlFor={`${formId}-due`}>Срок <span className="form-hint">необязательно</span></label>
          <input
            id={`${formId}-due`}
            className="input"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Отмена
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Сохраняем…' : isEdit ? 'Сохранить цель' : 'Поставить цель'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

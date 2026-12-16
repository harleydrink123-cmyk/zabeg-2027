import { useMemo, useState } from 'react';
import { Download, Eye, EyeOff, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CategoryBadge } from '../../components/CategoryBadge';
import { ProgressBar } from '../../components/GoalCard';
import { useApp } from '../../context/AppContext';
import {
  downloadCsv,
  formatDateShort,
  formatGoalValue,
  formatPercent,
  getErrorMessage,
} from '../../lib/format';
import type { AdminData, AdminGoal } from '../../types';

export function AdminGoals({
  data,
  reload,
}: {
  data: AdminData;
  reload: () => Promise<void>;
}) {
  const { api, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'done' | 'hidden'>('all');
  const [deleteTarget, setDeleteTarget] = useState<AdminGoal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.goals.filter((goal) => {
      if (status === 'active' && (goal.isHidden || goal.isCompleted)) return false;
      if (status === 'done' && (goal.isHidden || !goal.isCompleted)) return false;
      if (status === 'hidden' && !goal.isHidden) return false;
      if (!q) return true;
      return (
        goal.title.toLowerCase().includes(q) ||
        goal.employeeName.toLowerCase().includes(q) ||
        goal.description.toLowerCase().includes(q)
      );
    });
  }, [data.goals, query, status]);

  const exportCsv = () => {
    const rows: Array<Array<string | number | boolean | null>> = [
      ['Бегун', 'Цель', 'Категория', 'Тип', 'Прогресс %', 'Завершена', 'Скрыта', 'Срок', 'Отчётов'],
      ...data.goals.map((goal) => [
        goal.employeeName,
        goal.title,
        goal.category,
        goal.kind,
        Math.round(goal.progress * 100),
        goal.isCompleted ? 'да' : 'нет',
        goal.isHidden ? 'да' : 'нет',
        goal.dueDate ?? '',
        goal.updatesCount,
      ]),
    ];
    downloadCsv('zabeg-2027-goals.csv', rows);
  };

  const toggleHidden = async (goal: AdminGoal) => {
    try {
      await api.admin.setGoalHidden(goal.id, !goal.isHidden);
      showToast(goal.isHidden ? 'Цель снова видна коллегам.' : 'Цель скрыта от коллег.', 'info');
      await reload();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.admin.deleteGoal(deleteTarget.id);
      showToast('Цель удалена.', 'info');
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-section__head">
        <div>
          <span className="eyebrow">Модерация</span>
          <h2>Цели бегунов</h2>
          <p>Скрытая цель исчезает из профиля, дорожки и ленты, но остаётся в базе до решения администратора.</p>
        </div>
        <div className="admin-section__actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={exportCsv}>
            <Download size={14} /> CSV
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <label className="search-field">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск по цели или бегуну"
            aria-label="Поиск целей"
          />
        </label>
        <div className="chips">
          {([
            ['all', 'Все'],
            ['active', 'В работе'],
            ['done', 'Завершённые'],
            ['hidden', 'Скрытые'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip ${status === id ? 'chip--active' : ''}`}
              onClick={() => setStatus(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="admin-muted">Показано: {filtered.length}</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table admin-table--goals">
          <thead>
            <tr>
              <th>Цель</th>
              <th>Бегун</th>
              <th>Категория</th>
              <th>Значение</th>
              <th>Прогресс</th>
              <th>Статус</th>
              <th aria-label="Действия" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((goal) => (
              <tr key={goal.id} className={goal.isHidden ? 'admin-row--muted' : undefined}>
                <td>
                  <strong>{goal.title}</strong>
                  {goal.description && <small className="admin-cell-sub">{goal.description}</small>}
                </td>
                <td>{goal.employeeName}</td>
                <td><CategoryBadge category={goal.category} size="sm" /></td>
                <td>
                  {goal.kind === 'numeric'
                    ? `${formatGoalValue(goal.currentValue)} / ${formatGoalValue(goal.targetValue)} ${goal.unit}`
                    : `${goal.steps.filter((step) => step.done).length} / ${goal.steps.length} этапов`}
                  {goal.dueDate && <small className="admin-cell-sub">до {formatDateShort(goal.dueDate)}</small>}
                </td>
                <td>
                  <div className="admin-progress-cell">
                    <ProgressBar value={goal.progress} />
                    <strong>{formatPercent(goal.progress)}</strong>
                  </div>
                </td>
                <td>
                  <div className="admin-pills">
                    {goal.isCompleted && <span className="status-pill status-pill--ok">Финиш</span>}
                    {goal.isHidden && <span className="status-pill status-pill--warn">Скрыта</span>}
                    {!goal.isCompleted && !goal.isHidden && <span className="status-pill">В работе</span>}
                  </div>
                </td>
                <td className="admin-table__actions">
                  <button
                    type="button"
                    className="icon-btn"
                    title={goal.isHidden ? 'Показать коллегам' : 'Скрыть от коллег'}
                    onClick={() => void toggleHidden(goal)}
                  >
                    {goal.isHidden ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    title="Удалить цель"
                    onClick={() => setDeleteTarget(goal)}
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="admin-empty-cell">Целей по этому фильтру нет.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить цель?"
        message={
          deleteTarget
            ? `Цель «${deleteTarget.title}» бегуна ${deleteTarget.employeeName} и все отчёты по ней будут удалены безвозвратно.`
            : ''
        }
        confirmLabel="Удалить"
        danger
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

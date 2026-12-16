import { useMemo, useState } from 'react';
import { Download, Eye, EyeOff, Trash2 } from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useApp } from '../../context/AppContext';
import {
  downloadCsv,
  formatDateTime,
  formatPercent,
  getErrorMessage,
} from '../../lib/format';
import type { AdminData, AdminUpdate } from '../../types';

export function AdminUpdates({
  data,
  reload,
}: {
  data: AdminData;
  reload: () => Promise<void>;
}) {
  const { api, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | 'visible' | 'hidden'>('all');
  const [deleteTarget, setDeleteTarget] = useState<AdminUpdate | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.updates.filter((update) => {
      if (status === 'visible' && update.isHidden) return false;
      if (status === 'hidden' && !update.isHidden) return false;
      if (!q) return true;
      return (
        update.employeeName.toLowerCase().includes(q) ||
        update.goalTitle.toLowerCase().includes(q) ||
        update.note.toLowerCase().includes(q)
      );
    });
  }, [data.updates, query, status]);

  const exportCsv = () => {
    const rows: Array<Array<string | number | boolean | null>> = [
      ['Дата', 'Бегун', 'Цель', 'Прогресс %', 'Комментарий', 'Настроение', 'Реакции', 'Скрыт'],
      ...data.updates.map((update) => {
        const reactions =
          update.reactions.clap +
          update.reactions.fire +
          update.reactions.muscle +
          update.reactions.heart;
        return [
          update.createdAt,
          update.employeeName,
          update.goalTitle,
          Math.round(update.progress * 100),
          update.note,
          update.mood,
          reactions,
          update.isHidden ? 'да' : 'нет',
        ];
      }),
    ];
    downloadCsv('zabeg-2027-updates.csv', rows);
  };

  const toggleHidden = async (update: AdminUpdate) => {
    try {
      await api.admin.setUpdateHidden(update.id, !update.isHidden);
      showToast(update.isHidden ? 'Отчёт снова виден коллегам.' : 'Отчёт скрыт из ленты и профиля.', 'info');
      await reload();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.admin.deleteUpdate(deleteTarget.id);
      showToast('Отчёт удалён.', 'info');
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
          <h2>Отчёты о прогрессе</h2>
          <p>Скрытые отчёты не видны в ленте и профилях, но остаются в базе. Удаление необратимо.</p>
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
            placeholder="Поиск по бегуну, цели или комментарию"
            aria-label="Поиск отчётов"
          />
        </label>
        <div className="chips">
          {([
            ['all', 'Все'],
            ['visible', 'Видимые'],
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
        <table className="admin-table admin-table--updates">
          <thead>
            <tr>
              <th>Когда</th>
              <th>Бегун</th>
              <th>Цель</th>
              <th>Прогресс</th>
              <th>Комментарий</th>
              <th>Реакции</th>
              <th aria-label="Действия" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((update) => {
              const reactions =
                update.reactions.clap +
                update.reactions.fire +
                update.reactions.muscle +
                update.reactions.heart;
              return (
                <tr key={update.id} className={update.isHidden ? 'admin-row--muted' : undefined}>
                  <td className="admin-muted">{formatDateTime(update.createdAt)}</td>
                  <td>
                    <span className="admin-person">
                      <Avatar name={update.employeeName} photoUrl={update.employeePhotoUrl} size="xs" />
                      {update.employeeName}
                    </span>
                  </td>
                  <td>{update.goalTitle}</td>
                  <td><strong>{formatPercent(update.progress)}</strong></td>
                  <td className="admin-note-cell">
                    {update.note || '—'}
                    {update.isHidden && <span className="status-pill status-pill--warn">Скрыт</span>}
                  </td>
                  <td>👏 {update.reactions.clap} · 🔥 {update.reactions.fire} · 💪 {update.reactions.muscle} · ❤️ {update.reactions.heart}
                    <small className="admin-cell-sub">всего: {reactions}</small>
                  </td>
                  <td className="admin-table__actions">
                    <button
                      type="button"
                      className="icon-btn"
                      title={update.isHidden ? 'Показать коллегам' : 'Скрыть от коллег'}
                      onClick={() => void toggleHidden(update)}
                    >
                      {update.isHidden ? <Eye size={15} /> : <EyeOff size={15} />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      title="Удалить отчёт"
                      onClick={() => setDeleteTarget(update)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="admin-empty-cell">Отчётов по этому фильтру нет.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить отчёт?"
        message={
          deleteTarget
            ? `Отчёт ${deleteTarget.employeeName} о цели «${deleteTarget.goalTitle}» и все реакции на него будут удалены безвозвратно.`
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

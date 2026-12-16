import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Modal } from '../../components/Modal';
import { useApp } from '../../context/AppContext';
import {
  downloadCsv,
  formatPercent,
  getErrorMessage,
} from '../../lib/format';
import type {
  AdminData,
  AdminEmployee,
  BulkEmployeeInput,
  EmployeeInput,
} from '../../types';

interface EmployeeModalState {
  open: boolean;
  mode: 'create' | 'edit';
  employee: AdminEmployee | null;
}

function parseImportLines(text: string): BulkEmployeeInput[] {
  const rows: BulkEmployeeInput[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const parts = line.split(/[;\t]/).map((part) => part.trim());
    const fullName = parts[0] ?? '';
    if (fullName.length < 2) continue;
    rows.push({
      fullName,
      position: parts[1] ?? '',
      about: parts.slice(2).join('; ').trim(),
    });
  }
  return rows;
}

function EmployeeFormModal({
  state,
  nextSortOrder,
  onClose,
  onSaved,
}: {
  state: EmployeeModalState;
  nextSortOrder: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { api, showToast } = useApp();
  const fieldId = useId();
  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState('');
  const [about, setAbout] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('0');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!state.open) return;
    setError(null);
    setSaving(false);
    setUploading(false);
    if (state.mode === 'edit' && state.employee) {
      setFullName(state.employee.fullName);
      setPosition(state.employee.position);
      setAbout(state.employee.about);
      setIsActive(state.employee.isActive);
      setSortOrder(String(state.employee.sortOrder));
      setPhotoUrl(state.employee.photoUrl);
    } else {
      setFullName('');
      setPosition('');
      setAbout('');
      setIsActive(true);
      setSortOrder(String(nextSortOrder));
      setPhotoUrl(null);
    }
  }, [state, nextSortOrder]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await api.admin.uploadPhoto(state.employee?.id ?? `new-${Date.now()}`, file);
      setPhotoUrl(url);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const input: EmployeeInput = {
        fullName: fullName.trim(),
        position: position.trim(),
        about: about.trim(),
        isActive,
        sortOrder: Number(sortOrder) || 0,
        photoUrl,
      };
      if (state.mode === 'edit' && state.employee) {
        await api.admin.updateEmployee(state.employee.id, input);
      } else {
        await api.admin.createEmployee(input);
      }
      showToast(state.mode === 'edit' ? 'Сотрудник сохранён.' : 'Сотрудник добавлен.', 'success');
      await onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={state.open}
      onClose={onClose}
      title={state.mode === 'edit' ? 'Редактировать сотрудника' : 'Новый сотрудник'}
      subtitle="Профиль появится в списке на стартовой странице"
      wide
    >
      <form className="goal-form" onSubmit={handleSubmit}>
        <div className="employee-form__photo">
          <Avatar name={fullName || '?'} photoUrl={photoUrl} size="xl" />
          <div>
            <label className="btn btn--ghost btn--sm employee-form__upload">
              <Upload size={14} />
              {uploading ? 'Загружаем…' : photoUrl ? 'Заменить фото' : 'Загрузить фото'}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => void handleFile(event.target.files?.[0])}
                disabled={uploading}
              />
            </label>
            {photoUrl && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPhotoUrl(null)}>
                Убрать
              </button>
            )}
            <span className="form-hint">Фото сжимается до 640 px. Без фото будет аватар с инициалами.</span>
          </div>
        </div>
        <div className="form-field">
          <label htmlFor={`${fieldId}-name`}>ФИО</label>
          <input
            id={`${fieldId}-name`}
            className="input"
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={120}
            required
            autoFocus
          />
        </div>
        <div className="form-grid form-grid--2">
          <div className="form-field">
            <label htmlFor={`${fieldId}-position`}>Должность</label>
            <input
              id={`${fieldId}-position`}
              className="input"
              type="text"
              value={position}
              onChange={(event) => setPosition(event.target.value)}
              maxLength={120}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${fieldId}-order`}>Порядок в списке</label>
            <input
              id={`${fieldId}-order`}
              className="input"
              type="number"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor={`${fieldId}-about`}>О себе / девиз</label>
          <textarea
            id={`${fieldId}-about`}
            className="input textarea"
            value={about}
            onChange={(event) => setAbout(event.target.value)}
            rows={2}
            maxLength={300}
          />
        </div>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          <span>
            <strong>Активен в забеге</strong>
            <small>Неактивные профили не видны коллегам и не попадают на дорожку</small>
          </span>
        </label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Отмена
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving || uploading}>
            {saving ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AdminEmployees({
  data,
  reload,
}: {
  data: AdminData;
  reload: () => Promise<void>;
}) {
  const { api, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [modalState, setModalState] = useState<EmployeeModalState>({
    open: false,
    mode: 'create',
    employee: null,
  });
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminEmployee | null>(null);
  const [deleting, setDeleting] = useState(false);

  const nextSortOrder = useMemo(
    () => Math.max(0, ...data.employees.map((item) => item.sortOrder)) + 1,
    [data.employees],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.employees;
    return data.employees.filter(
      (item) =>
        item.fullName.toLowerCase().includes(q) ||
        item.position.toLowerCase().includes(q),
    );
  }, [data.employees, query]);

  const importRows = useMemo(() => parseImportLines(importText), [importText]);

  const exportCsv = () => {
    const rows: Array<Array<string | number | boolean | null>> = [
      ['ФИО', 'Должность', 'О себе', 'Порядок', 'Активен', 'Цели', 'Завершено', 'Прогресс %', 'Отчёты'],
      ...data.employees.map((employee) => [
        employee.fullName,
        employee.position,
        employee.about,
        employee.sortOrder,
        employee.isActive ? 'да' : 'нет',
        employee.goalsTotal,
        employee.goalsCompleted,
        Math.round(employee.avgProgress * 100),
        employee.updatesCount,
      ]),
    ];
    downloadCsv('zabeg-2027-employees.csv', rows);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.admin.deleteEmployee(deleteTarget.id);
      showToast('Сотрудник и его цели удалены.', 'info');
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleImport = async () => {
    if (importRows.length === 0) {
      setImportError('Добавьте хотя бы одну строку в формате «ФИО;Должность;О себе».');
      return;
    }
    setImporting(true);
    setImportError(null);
    try {
      const created = await api.admin.bulkCreateEmployees(importRows);
      showToast(
        created > 0
          ? `Импортировано сотрудников: ${created}.`
          : 'Новых сотрудников не найдено — возможно, все уже есть в списке.',
        created > 0 ? 'success' : 'info',
      );
      setImportOpen(false);
      setImportText('');
      await reload();
    } catch (err) {
      setImportError(getErrorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-section__head">
        <div>
          <span className="eyebrow">Участники</span>
          <h2>Сотрудники</h2>
          <p>Профили создаёт только администратор. Коллеги выбирают себя из списка на старте.</p>
        </div>
        <div className="admin-section__actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={exportCsv}>
            <Download size={14} /> CSV
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setImportOpen(true)}>
            <UserPlus size={14} /> Импорт
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => setModalState({ open: true, mode: 'create', employee: null })}
          >
            <Plus size={15} /> Добавить
          </button>
        </div>
      </div>

      <div className="admin-toolbar">
        <label className="search-field">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск по имени или должности"
            aria-label="Поиск сотрудников"
          />
        </label>
        <span className="admin-muted">Всего: {data.employees.length}</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Сотрудник</th>
              <th>Должность</th>
              <th>Цели</th>
              <th>Прогресс</th>
              <th>Статус</th>
              <th aria-label="Действия" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((employee) => (
              <tr key={employee.id} className={!employee.isActive ? 'admin-row--muted' : undefined}>
                <td>
                  <span className="admin-person">
                    <Avatar name={employee.fullName} photoUrl={employee.photoUrl} size="sm" />
                    <span>
                      <strong>{employee.fullName}</strong>
                      {employee.about && <small>{employee.about}</small>}
                    </span>
                  </span>
                </td>
                <td>{employee.position || '—'}</td>
                <td>
                  {employee.goalsCompleted} / {employee.goalsTotal}
                  <small className="admin-cell-sub">{employee.updatesCount} отчётов</small>
                </td>
                <td><strong>{formatPercent(employee.avgProgress)}</strong></td>
                <td>
                  <span className={employee.isActive ? 'status-pill status-pill--ok' : 'status-pill'}>
                    {employee.isActive ? 'Активен' : 'Скрыт'}
                  </span>
                </td>
                <td className="admin-table__actions">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Редактировать"
                    onClick={() => setModalState({ open: true, mode: 'edit', employee })}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    title="Удалить"
                    onClick={() => setDeleteTarget(employee)}
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="admin-empty-cell">Никого не нашли.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <EmployeeFormModal
        state={modalState}
        nextSortOrder={nextSortOrder}
        onClose={() => setModalState((current) => ({ ...current, open: false }))}
        onSaved={reload}
      />

      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Импорт сотрудников"
        subtitle="Каждая строка — один человек: ФИО;Должность;О себе"
        wide
      >
        <div className="goal-form">
          <div className="form-field">
            <label htmlFor="bulk-import">Список сотрудников</label>
            <textarea
              id="bulk-import"
              className="input textarea textarea--mono"
              rows={8}
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              placeholder={'Анна Морозова;HR-директор;Собираю людей и хорошее настроение\nДмитрий Соколов;Ведущий разработчик;Пишу код'}
            />
            <span className="form-hint">
              Разделитель — точка с запятой. Уже существующие имена и пустые строки пропускаются.
              {importText.trim() && ` Найдено строк: ${importRows.length}.`}
            </span>
          </div>
          {importError && <div className="form-error" role="alert">{importError}</div>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setImportOpen(false)} disabled={importing}>
              Отмена
            </button>
            <button type="button" className="btn btn--primary" onClick={() => void handleImport()} disabled={importing}>
              {importing ? 'Импортируем…' : `Импортировать (${importRows.length})`}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить сотрудника?"
        message={
          deleteTarget
            ? `Профиль «${deleteTarget.fullName}», все его цели, отчёты и реакции будут удалены безвозвратно. Если нужно просто скрыть — снимите галочку «Активен» в редактировании.`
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

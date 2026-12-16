import { useEffect, useId, useState, type FormEvent } from 'react';
import { useApp } from '../context/AppContext';
import { getErrorMessage } from '../lib/format';
import { Modal } from './Modal';

export function EditProfileModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { state, updateProfile } = useApp();
  const fieldId = useId();
  const [position, setPosition] = useState('');
  const [about, setAbout] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !state) return;
    setPosition(state.me.position);
    setAbout(state.me.about);
    setError(null);
    setSaving(false);
  }, [open, state]);

  if (!state) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateProfile({ position, about });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Мой профиль" subtitle="Пара слов о себе для коллег">
      <form className="profile-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor={`${fieldId}-position`}>Должность</label>
          <input
            id={`${fieldId}-position`}
            className="input"
            type="text"
            value={position}
            onChange={(event) => setPosition(event.target.value)}
            maxLength={120}
            placeholder="Например, ведущий инженер"
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${fieldId}-about`}>О себе / девиз</label>
          <textarea
            id={`${fieldId}-about`}
            className="input textarea"
            value={about}
            onChange={(event) => setAbout(event.target.value)}
            rows={3}
            maxLength={300}
            placeholder="Чем занимаетесь и что вас вдохновляет"
          />
          <span className="form-hint form-hint--right">{about.length}/300</span>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Отмена
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

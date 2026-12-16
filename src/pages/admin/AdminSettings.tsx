import { useEffect, useId, useState, type FormEvent } from 'react';
import { Flag, Save, RotateCcw, Trophy } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { IS_DEMO } from '../../config';
import { useApp } from '../../context/AppContext';
import {
  fromDateTimeLocal,
  getErrorMessage,
  toDateTimeLocal,
} from '../../lib/format';
import type { AdminData, Settings } from '../../types';

export function AdminSettings({
  data,
  reload,
}: {
  data: AdminData;
  reload: () => Promise<void>;
}) {
  const { api, showToast } = useApp();
  const fieldId = useId();
  const [form, setForm] = useState<Settings>(data.settings);
  const [finaleInput, setFinaleInput] = useState(toDateTimeLocal(data.settings.finaleAt));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finaleConfirm, setFinaleConfirm] = useState<null | boolean>(null);
  const [resetting, setResetting] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  useEffect(() => {
    setForm(data.settings);
    setFinaleInput(toDateTimeLocal(data.settings.finaleAt));
  }, [data.settings]);

  const setField = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const save = async (nextSettings: Settings) => {
    setError(null);
    setSaving(true);
    try {
      await api.admin.updateSettings(nextSettings);
      showToast('Настройки сохранены.', 'success');
      await reload();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const payload: Settings = {
      ...form,
      eventTitle: form.eventTitle.trim(),
      eventTagline: form.eventTagline.trim(),
      finaleAt: fromDateTimeLocal(finaleInput),
    };
    if (payload.finaleMode !== data.settings.finaleMode) {
      setFinaleConfirm(payload.finaleMode);
      return;
    }
    await save(payload);
  };

  const handleFinaleToggle = () => {
    const next = { ...form, finaleMode: !data.settings.finaleMode };
    setFinaleConfirm(next.finaleMode);
  };

  const confirmFinale = async () => {
    const enable = Boolean(finaleConfirm);
    const next = { ...form, finaleMode: enable };
    setFinaleConfirm(null);
    setForm(next);
    await save(next);
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await api.admin.resetDemo();
      showToast('Демо-данные сброшены к начальному состоянию.', 'success');
      setResetConfirm(false);
      await reload();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-section__head">
        <div>
          <span className="eyebrow">Конфигурация</span>
          <h2>Настройки забега</h2>
          <p>Название, дата финала, лимиты и финальный режим. Изменения сразу видят все коллеги.</p>
        </div>
      </div>

      <div className="admin-columns admin-columns--settings">
        <form className="admin-card goal-form" onSubmit={(event) => void handleSubmit(event)}>
          <div className="form-grid form-grid--2">
            <div className="form-field">
              <label htmlFor={`${fieldId}-title`}>Название события</label>
              <input
                id={`${fieldId}-title`}
                className="input"
                type="text"
                value={form.eventTitle}
                onChange={(event) => setField('eventTitle', event.target.value)}
                maxLength={120}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor={`${fieldId}-tagline`}>Слоган</label>
              <input
                id={`${fieldId}-tagline`}
                className="input"
                type="text"
                value={form.eventTagline}
                onChange={(event) => setField('eventTagline', event.target.value)}
                maxLength={160}
              />
            </div>
          </div>

          <div className="form-grid form-grid--3">
            <div className="form-field">
              <label htmlFor={`${fieldId}-year`}>Год</label>
              <input
                id={`${fieldId}-year`}
                className="input"
                type="number"
                value={form.seasonYear}
                onChange={(event) => setField('seasonYear', Number(event.target.value) || 0)}
                min={2020}
                max={2100}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor={`${fieldId}-finale`}>Дата и время финала</label>
              <input
                id={`${fieldId}-finale`}
                className="input"
                type="datetime-local"
                value={finaleInput}
                onChange={(event) => setFinaleInput(event.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor={`${fieldId}-max`}>Максимум целей на бегуна</label>
              <input
                id={`${fieldId}-max`}
                className="input"
                type="number"
                value={form.maxGoalsPerUser}
                onChange={(event) => setField('maxGoalsPerUser', Number(event.target.value) || 0)}
                min={1}
                max={50}
                required
              />
            </div>
          </div>

          <div className="form-field form-field--narrow">
            <label htmlFor={`${fieldId}-teamgoal`}>Командная цель — завершённых целей</label>
            <input
              id={`${fieldId}-teamgoal`}
              className="input"
              type="number"
              value={form.teamGoal}
              onChange={(event) => setField('teamGoal', Number(event.target.value) || 0)}
              min={1}
              max={10000}
              required
            />
            <span className="form-hint">Отображается на главной странице и в админке как общий прогресс команды.</span>
          </div>

          {error && <div className="form-error" role="alert">{error}</div>}

          <div className="modal__actions modal__actions--left">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Сохраняем…' : 'Сохранить настройки'}
            </button>
          </div>
        </form>

        <div className="admin-stack">
          <section className={`admin-card finale-card ${data.settings.finaleMode ? 'finale-card--on' : ''}`}>
            <div className="finale-card__icon">
              {data.settings.finaleMode ? <Trophy size={22} /> : <Flag size={22} />}
            </div>
            <span className="eyebrow">Финальный режим</span>
            <h2>{data.settings.finaleMode ? 'Финал включён' : 'Забег продолжается'}</h2>
            <p className="admin-muted">
              {data.settings.finaleMode
                ? 'Коллеги не могут создавать цели и отправлять отчёты. Включает финальные итоги и замораживает результаты.'
                : 'Когда придёт время подводить итоги, включите финальный режим — приём отчётов остановится, а результаты зафиксируются.'}
            </p>
            <button
              type="button"
              className={data.settings.finaleMode ? 'btn btn--ghost' : 'btn btn--finish'}
              onClick={handleFinaleToggle}
              disabled={saving}
            >
              {data.settings.finaleMode ? 'Вернуть приём отчётов' : 'Зажечь финал 🏁'}
            </button>
          </section>

          {IS_DEMO && (
            <section className="admin-card">
              <span className="eyebrow">Демо-режим</span>
              <h2>Сбросить демо-данные</h2>
              <p className="admin-muted">
                Вернуть вымышленных бегунов, цели и отчёты к исходному состоянию. Реальные данные Supabase не затрагиваются.
              </p>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setResetConfirm(true)}
              >
                <RotateCcw size={15} /> Сбросить демо
              </button>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={finaleConfirm !== null}
        title={finaleConfirm ? 'Включить финальный режим?' : 'Вернуть приём отчётов?'}
        message={
          finaleConfirm
            ? 'Коллеги больше не смогут создавать цели, редактировать их и отправлять новые отчёты. Реакции поддержки останутся доступны.'
            : 'Коллеги снова смогут ставить цели, редактировать их и отправлять отчёты о прогрессе.'
        }
        confirmLabel={finaleConfirm ? 'Включить финал' : 'Вернуть отчёты'}
        danger={Boolean(finaleConfirm)}
        busy={saving}
        onConfirm={() => void confirmFinale()}
        onCancel={() => setFinaleConfirm(null)}
      />

      <ConfirmDialog
        open={resetConfirm}
        title="Сбросить демо-данные?"
        message="Все изменения в демо-режиме будут потеряны. Вымышленные бегуны и их цели вернутся к исходному набору."
        confirmLabel="Сбросить"
        danger
        busy={resetting}
        onConfirm={() => void handleResetDemo()}
        onCancel={() => setResetConfirm(false)}
      />
    </div>
  );
}

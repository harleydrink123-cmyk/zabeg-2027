import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import { AppBackground } from '../components/AppBackground';
import { EmptyState } from '../components/EmptyState';
import { LoadingScreen, PageLoader } from '../components/LoadingScreen';
import { Logo } from '../components/Logo';
import { IS_DEMO } from '../config';
import { useApp } from '../context/AppContext';
import { cn, getErrorMessage } from '../lib/format';
import type { AdminData, AdminSession } from '../types';
import { AdminEmployees } from './admin/AdminEmployees';
import { AdminGoals } from './admin/AdminGoals';
import { AdminOverview } from './admin/AdminOverview';
import { AdminSettings } from './admin/AdminSettings';
import { AdminUpdates } from './admin/AdminUpdates';

type TabId = 'overview' | 'employees' | 'goals' | 'updates' | 'settings';

const TABS: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Обзор', icon: LayoutDashboard },
  { id: 'employees', label: 'Сотрудники', icon: Users },
  { id: 'goals', label: 'Цели', icon: Target },
  { id: 'updates', label: 'Отчёты', icon: MessageSquareText },
  { id: 'settings', label: 'Настройки', icon: SettingsIcon },
];

export function AdminPage() {
  const { api, showToast } = useApp();
  const fieldId = useId();
  const [checking, setChecking] = useState(true);
  const [session, setSession] = useState<AdminSession | null>(null);
  const [access, setAccess] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordUnlocked, setPasswordUnlocked] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('overview');
  const [data, setData] = useState<AdminData | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadData = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setDataLoading(true);
      setDataError(null);
      try {
        const next = await api.admin.getData();
        setData(next);
      } catch (err) {
        setDataError(getErrorMessage(err));
      } finally {
        setDataLoading(false);
        setRefreshing(false);
      }
    },
    [api],
  );

  const init = useCallback(async () => {
    setChecking(true);
    try {
      const current = await api.admin.getSession();
      if (!current) {
        setSession(null);
        setAccess(null);
        return;
      }
      setSession(current);
      const ok = await api.admin.checkAccess();
      setAccess(ok);
      if (ok) await loadData();
    } catch (err) {
      setAuthError(getErrorMessage(err));
    } finally {
      setChecking(false);
    }
  }, [api, loadData]);

  useEffect(() => {
    void init();
  }, [init]);

  // Не даём браузерному менеджеру паролей подставлять сохранённый пароль:
  // до первого фокуса поле только для чтения, и таймеры дополнительно чистят
  // возможное автозаполнение.
  useEffect(() => {
    if (session) return;
    if (!passwordUnlocked) {
      const clearAutofill = () => {
        if (!passwordUnlocked && passwordRef.current) {
          passwordRef.current.value = '';
        }
      };
      clearAutofill();
      const timers = [120, 450, 1000, 1800].map((ms) =>
        window.setTimeout(clearAutofill, ms),
      );
      return () => timers.forEach((id) => window.clearTimeout(id));
    }
    return undefined;
  }, [session, checking, passwordUnlocked]);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      await api.admin.signIn(email.trim(), password);
      const current = await api.admin.getSession();
      const ok = await api.admin.checkAccess();
      if (!ok) {
        await api.admin.signOut();
        setSession(null);
        setAccess(null);
        setAuthError('Этот аккаунт не добавлен в таблицу администраторов (admins).');
        return;
      }
      setSession(current);
      setAccess(true);
      setPassword('');
      setPasswordUnlocked(false);
      await loadData();
    } catch (err) {
      setAuthError(getErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await api.admin.signOut();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
    setSession(null);
    setAccess(null);
    setData(null);
    setAuthError(null);
    setPassword('');
    setPasswordUnlocked(false);
    setTab('overview');
  };

  const reload = useCallback(async () => {
    await loadData(true);
  }, [loadData]);

  if (checking) {
    return (
      <div className="app-shell app-shell--admin">
        <AppBackground />
        <LoadingScreen label="Проверяем доступ к пульту забега…" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="app-shell app-shell--admin">
        <AppBackground />
        <div className="admin-auth">
          <div className="admin-auth__intro">
            <Logo />
            <span className="eyebrow"><ShieldCheck size={14} /> Пульт администратора</span>
            <h1>Управляйте забегом</h1>
            <p>
              Здесь добавляют сотрудников, следят за целями и отчётами, модерируют ленту
              и открывают финал года. Вход — через Supabase Auth.
            </p>
            <ul className="admin-auth__list">
              <li>Профили коллег и загрузка фото</li>
              <li>Модерация целей и отчётов о прогрессе</li>
              <li>Настройки события и командной цели</li>
              <li>Финальный режим и экспорт данных</li>
            </ul>
            <Link to="/" className="btn btn--ghost btn--sm"><ArrowLeft size={14} /> На сайт</Link>
          </div>

          <form
            className="card admin-auth__card"
            autoComplete="off"
            onSubmit={(event) => void handleLogin(event)}
          >
            <span className="eyebrow">Вход</span>
            <h2>Админка «Забега {new Date().getFullYear() + 1}»</h2>
            <p className="admin-muted">Используйте email и пароль администратора из Supabase Auth.</p>
            <div className="form-field">
              <label htmlFor={`${fieldId}-email`}>Email</label>
              <input
                id={`${fieldId}-email`}
                className="input"
                type="email"
                name="zabeg-admin-email"
                autoComplete="off"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor={`${fieldId}-password`}>Пароль</label>
              <div className="password-field">
                <input
                  ref={passwordRef}
                  id={`${fieldId}-password`}
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  name="zabeg-admin-pass"
                  autoComplete="new-password"
                  readOnly={!passwordUnlocked}
                  onFocus={() => setPasswordUnlocked(true)}
                  onPointerDown={() => setPasswordUnlocked(true)}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="icon-btn password-field__toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {authError && <div className="form-error" role="alert">{authError}</div>}
            {IS_DEMO && (
              <div className="demo-hint">
                <strong>Демо-режим.</strong> Подойдёт любой email, пароль — <code>admin</code>.
              </div>
            )}
            <button type="submit" className="btn btn--primary btn--block" disabled={authBusy}>
              {authBusy ? 'Входим…' : 'Войти в админку'}
            </button>
            <Link to="/" className="admin-auth__back">← Вернуться на сайт</Link>
          </form>
        </div>
      </div>
    );
  }

  if (access === false) {
    return (
      <div className="app-shell app-shell--admin">
        <AppBackground />
        <div className="admin-auth admin-auth--single">
          <div className="card admin-auth__card">
            <span className="eyebrow">Доступ ограничен</span>
            <h2>Этот аккаунт не администратор</h2>
            <p className="admin-muted">
              Вы вошли как <strong>{session.email}</strong>, но этого email нет в таблице{' '}
              <code>admins</code>. Попросите владельца проекта добавить его или войдите под другим аккаунтом.
            </p>
            <button type="button" className="btn btn--primary" onClick={() => void handleSignOut()}>
              Выйти
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell app-shell--admin">
      <AppBackground />
      <header className="admin-header">
        <div className="admin-header__inner">
          <Link to="/" className="admin-header__brand"><Logo compact /></Link>
          <span className="admin-header__badge">Админка</span>
          {IS_DEMO && <span className="demo-badge">Демо</span>}
          <div className="admin-header__right">
            <span className="admin-header__email">{session.email}</span>
            <Link to="/" className="btn btn--ghost btn--sm"><ArrowLeft size={14} /> На сайт</Link>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => void handleSignOut()}>
              <LogOut size={14} /> Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="admin-main page-wrap">
        <div className="admin-title-row">
          <div>
            <span className="eyebrow">Пульт забега</span>
            <h1>Админка</h1>
            <p>Управление бегунами, целями, отчётами и настройками «Забега {data?.settings.seasonYear ?? 2027}».</p>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => void reload()}
            disabled={refreshing || dataLoading}
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : undefined} /> Обновить
          </button>
        </div>

        <nav className="admin-tabs" aria-label="Разделы админки">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn('admin-tab', tab === item.id && 'admin-tab--active')}
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
            >
              <item.icon size={16} />
              <span>{item.label}</span>
              {data && item.id === 'employees' && <b>{data.employees.length}</b>}
              {data && item.id === 'goals' && <b>{data.goals.length}</b>}
              {data && item.id === 'updates' && <b>{data.updates.length}</b>}
            </button>
          ))}
        </nav>

        {dataLoading && !data ? (
          <PageLoader label="Загружаем данные админки…" />
        ) : dataError && !data ? (
          <EmptyState
            emoji="📡"
            title="Не удалось загрузить данные"
            text={dataError}
            action={
              <button type="button" className="btn btn--primary" onClick={() => void reload()}>
                Попробовать ещё раз
              </button>
            }
          />
        ) : data ? (
          <>
            {dataError && <div className="form-error admin-inline-error" role="alert">{dataError}</div>}
            {tab === 'overview' && (
              <AdminOverview data={data} onRefresh={() => void reload()} refreshing={refreshing} />
            )}
            {tab === 'employees' && <AdminEmployees data={data} reload={reload} />}
            {tab === 'goals' && <AdminGoals data={data} reload={reload} />}
            {tab === 'updates' && <AdminUpdates data={data} reload={reload} />}
            {tab === 'settings' && <AdminSettings data={data} reload={reload} />}
          </>
        ) : null}
      </main>
    </div>
  );
}

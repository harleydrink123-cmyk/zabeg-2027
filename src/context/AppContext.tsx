import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { EMPLOYEE_STORAGE_KEY } from '../config';
import { api } from '../lib/api';
import { getErrorMessage, newId } from '../lib/format';
import type {
  AppApi,
  AppState,
  Goal,
  GoalDraft,
  GoalUpdate,
  PublicBootstrap,
  PublicEmployee,
  ReactionKind,
  ReactionToggleResult,
  ReportProgressInput,
  ReportProgressResult,
  UpdateProfileInput,
} from '../types';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface AppContextValue {
  api: AppApi;
  employeeId: string | null;
  state: AppState | null;
  bootstrap: PublicBootstrap | null;
  initializing: boolean;
  loading: boolean;
  error: string | null;
  toasts: Toast[];
  login(employee: PublicEmployee): Promise<void>;
  logout(): void;
  refresh(silent?: boolean): Promise<void>;
  refreshBootstrap(): Promise<void>;
  createGoal(input: GoalDraft): Promise<Goal>;
  updateGoalDetails(goalId: string, input: GoalDraft): Promise<Goal>;
  reportProgress(
    goalId: string,
    input: ReportProgressInput,
  ): Promise<ReportProgressResult>;
  deleteGoal(goalId: string): Promise<void>;
  toggleReaction(
    updateId: string,
    kind: ReactionKind,
  ): Promise<ReactionToggleResult>;
  updateProfile(input: UpdateProfileInput): Promise<void>;
  showToast(message: string, type?: ToastType): void;
  dismissToast(id: string): void;
}

const AppContext = createContext<AppContextValue | null>(null);

function replaceUpdate(
  updates: GoalUpdate[] | undefined,
  next: GoalUpdate,
): GoalUpdate[] {
  if (!updates) return [];
  return updates.map((item) => (item.id === next.id ? next : item));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [employeeId, setEmployeeId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(EMPLOYEE_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [state, setState] = useState<AppState | null>(null);
  const [bootstrap, setBootstrap] = useState<PublicBootstrap | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = newId();
      setToasts((current) => [...current, { id, message, type }]);
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 4600);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const refreshBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await api.getPublicBootstrap();
      setBootstrap(next);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const clearSession = useCallback(() => {
    try {
      localStorage.removeItem(EMPLOYEE_STORAGE_KEY);
    } catch {
      // ignore
    }
    setEmployeeId(null);
    setState(null);
  }, []);

  const refresh = useCallback(
    async (silent = false) => {
      if (!employeeId) return;
      try {
        const next = await api.getState(employeeId);
        setState(next);
      } catch (err) {
        const message = getErrorMessage(err);
        if (
          message.toLocaleLowerCase('ru').includes('не найден') ||
          message.toLocaleLowerCase('ru').includes('ошибка')
        ) {
          clearSession();
          void refreshBootstrap();
          showToast('Бегун не найден. Выберите себя заново.', 'error');
          return;
        }
        if (!silent) showToast(message, 'error');
      }
    },
    [clearSession, employeeId, refreshBootstrap, showToast],
  );

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      if (employeeId) {
        try {
          const next = await api.getState(employeeId);
          if (cancelled) return;
          setState(next);
        } catch (err) {
          if (cancelled) return;
          clearSession();
          showToast(getErrorMessage(err), 'error');
          try {
            const next = await api.getPublicBootstrap();
            if (!cancelled) setBootstrap(next);
          } catch (bootstrapError) {
            if (!cancelled) setError(getErrorMessage(bootstrapError));
          }
        }
      } else {
        try {
          const next = await api.getPublicBootstrap();
          if (!cancelled) setBootstrap(next);
        } catch (err) {
          if (!cancelled) setError(getErrorMessage(err));
        }
      }
      if (!cancelled) setInitializing(false);
    };

    void init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!employeeId) return;
    const tick = () => {
      if (document.visibilityState === 'visible') void refresh(true);
    };
    const timer = window.setInterval(tick, 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [employeeId, refresh]);

  const login = useCallback(async (employee: PublicEmployee) => {
    setLoading(true);
    try {
      const next = await api.getState(employee.id);
      try {
        localStorage.setItem(EMPLOYEE_STORAGE_KEY, employee.id);
      } catch {
        // ignore
      }
      setEmployeeId(employee.id);
      setState(next);
      setError(null);
      window.scrollTo(0, 0);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
    window.scrollTo(0, 0);
    void refreshBootstrap();
  }, [clearSession, refreshBootstrap]);

  const createGoal = useCallback(
    async (input: GoalDraft) => {
      if (!employeeId) throw new Error('Сначала выберите себя.');
      const goal = await api.createGoal(employeeId, input);
      await refresh(true);
      showToast('Цель добавлена. Бегунок готов к старту!', 'success');
      return goal;
    },
    [employeeId, refresh, showToast],
  );

  const updateGoalDetails = useCallback(
    async (goalId: string, input: GoalDraft) => {
      if (!employeeId) throw new Error('Сначала выберите себя.');
      const goal = await api.updateGoalDetails(employeeId, goalId, input);
      await refresh(true);
      showToast('Цель обновлена.', 'success');
      return goal;
    },
    [employeeId, refresh, showToast],
  );

  const reportProgress = useCallback(
    async (goalId: string, input: ReportProgressInput) => {
      if (!employeeId) throw new Error('Сначала выберите себя.');
      const result = await api.reportProgress(employeeId, goalId, input);
      await refresh(true);
      showToast(
        result.completedNow
          ? 'Финиш! Цель закрыта 🏁'
          : 'Отчёт сохранён. Шаг вперёд!',
        'success',
      );
      return result;
    },
    [employeeId, refresh, showToast],
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (!employeeId) throw new Error('Сначала выберите себя.');
      await api.deleteGoal(employeeId, goalId);
      await refresh(true);
      showToast('Цель удалена.', 'info');
    },
    [employeeId, refresh, showToast],
  );

  const toggleReaction = useCallback(
    async (updateId: string, kind: ReactionKind) => {
      if (!employeeId) throw new Error('Сначала выберите себя.');
      const result = await api.toggleReaction(employeeId, updateId, kind);
      setState((current) =>
        current
          ? { ...current, recentUpdates: replaceUpdate(current.recentUpdates, result.update) }
          : current,
      );
      setBootstrap((current) =>
        current
          ? { ...current, recentUpdates: replaceUpdate(current.recentUpdates, result.update) }
          : current,
      );
      return result;
    },
    [employeeId],
  );

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (!employeeId) throw new Error('Сначала выберите себя.');
      await api.updateMyProfile(employeeId, input);
      await refresh(true);
      showToast('Профиль обновлён.', 'success');
    },
    [employeeId, refresh, showToast],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      api,
      employeeId,
      state,
      bootstrap,
      initializing,
      loading,
      error,
      toasts,
      login,
      logout,
      refresh,
      refreshBootstrap,
      createGoal,
      updateGoalDetails,
      reportProgress,
      deleteGoal,
      toggleReaction,
      updateProfile,
      showToast,
      dismissToast,
    }),
    [
      employeeId,
      state,
      bootstrap,
      initializing,
      loading,
      error,
      toasts,
      login,
      logout,
      refresh,
      refreshBootstrap,
      createGoal,
      updateGoalDetails,
      reportProgress,
      deleteGoal,
      toggleReaction,
      updateProfile,
      showToast,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}

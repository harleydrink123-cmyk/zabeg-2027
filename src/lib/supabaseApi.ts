import { requireSupabase } from './supabase';
import { compressImage } from './image';
import { computeEmployeeStats, withComputedGoal } from './logic';
import {
  rewritePhotoUrls,
  toCanonicalPhotoUrl,
  toDisplayPhotoUrl,
} from './urls';
import type {
  AdminData,
  AdminEmployee,
  AdminGoal,
  AdminSession,
  AdminUpdate,
  AppApi,
  AppState,
  CategoryId,
  EmployeeInput,
  FeedParams,
  FeedResult,
  Goal,
  GoalDraft,
  GoalKind,
  GoalStep,
  MoodId,
  ProfileData,
  PublicBootstrap,
  PublicEmployee,
  ReactionCounts,
  ReactionKind,
  ReactionToggleResult,
  ReportProgressInput,
  ReportProgressResult,
  Settings,
  UpdateProfileInput,
} from '../types';

interface EmployeeRow {
  id: string;
  full_name: string;
  position: string | null;
  about: string | null;
  photo_url: string | null;
  is_active: boolean;
  sort_order: number;
}

interface GoalRow {
  id: string;
  employee_id: string;
  title: string;
  description: string | null;
  category: CategoryId;
  kind: GoalKind;
  target_value: number | string;
  current_value: number | string;
  unit: string | null;
  steps: unknown;
  due_date: string | null;
  is_hidden: boolean;
  created_at: string;
  updated_at: string;
}

interface UpdateRow {
  id: string;
  goal_id: string;
  employee_id: string;
  progress: number | string;
  note: string | null;
  mood: MoodId;
  is_hidden: boolean;
  created_at: string;
}

interface ReactionRow {
  update_id: string;
  employee_id: string;
  kind: ReactionKind;
}

interface SettingsRow {
  id: number;
  event_title: string;
  event_tagline: string;
  season_year: number;
  finale_at: string;
  max_goals_per_user: number;
  team_goal: number;
  finale_mode: boolean;
}

function friendlyMessage(error: unknown, fallback: string): string {
  const raw =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : typeof error === 'string'
        ? error
        : '';
  const message = raw.trim();
  if (!message) return fallback;
  const lower = message.toLowerCase();

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('load failed')
  ) {
    return 'Не удалось связаться с сервером. Проверьте интернет и попробуйте ещё раз.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Неверный email или пароль.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email администратора не подтверждён. Подтвердите его в Supabase.';
  }
  if (lower.includes('duplicate key value')) {
    return 'Сотрудник с таким именем уже есть.';
  }
  if (lower.includes('row-level security')) {
    return 'Нет доступа. Проверьте, что ваш email добавлен в таблицу admins.';
  }
  if (lower.startsWith('pgrst')) return fallback;
  return message;
}

function fail(error: unknown, fallback: string): never {
  throw new Error(friendlyMessage(error, fallback));
}

function mapEmployee(row: EmployeeRow): PublicEmployee {
  return {
    id: row.id,
    fullName: row.full_name,
    position: row.position ?? '',
    about: row.about ?? '',
    photoUrl: toDisplayPhotoUrl(row.photo_url),
  };
}

function mapSettings(row: SettingsRow): Settings {
  return {
    eventTitle: row.event_title,
    eventTagline: row.event_tagline,
    seasonYear: row.season_year,
    finaleAt: row.finale_at,
    maxGoalsPerUser: row.max_goals_per_user,
    teamGoal: row.team_goal,
    finaleMode: row.finale_mode,
  };
}

function mapSteps(raw: unknown): GoalStep[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const step = (item ?? {}) as Record<string, unknown>;
    return {
      id: String(step.id ?? ''),
      text: String(step.text ?? ''),
      done: Boolean(step.done),
    };
  });
}

function mapGoal(row: GoalRow): Goal {
  return withComputedGoal({
    id: row.id,
    employeeId: row.employee_id,
    title: row.title,
    description: row.description ?? '',
    category: row.category,
    kind: row.kind,
    targetValue: Number(row.target_value),
    currentValue: Number(row.current_value),
    unit: row.unit ?? '',
    steps: mapSteps(row.steps),
    dueDate: row.due_date,
    progress: 0,
    isCompleted: false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

function emptyCounts(): ReactionCounts {
  return { clap: 0, fire: 0, muscle: 0, heart: 0 };
}

export const supabaseApi: AppApi = {
  mode: 'supabase',

  async getPublicBootstrap(): Promise<PublicBootstrap> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_public_bootstrap');
    if (error) fail(error, 'Не удалось загрузить данные забега.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return rewritePhotoUrls(data as PublicBootstrap);
  },

  async getState(employeeId: string): Promise<AppState> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_app_state', {
      p_employee_id: employeeId,
    });
    if (error) fail(error, 'Не удалось загрузить дорожку.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return rewritePhotoUrls(data as AppState);
  },

  async getFeed(
    viewerId: string | null,
    params: FeedParams = {},
  ): Promise<FeedResult> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_feed', {
      p_viewer_id: viewerId,
      p_limit: params.limit ?? 20,
      p_offset: params.offset ?? 0,
      p_filter: params.filter ?? null,
    });
    if (error) fail(error, 'Не удалось загрузить ленту.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return rewritePhotoUrls(data as FeedResult);
  },

  async getProfile(
    employeeId: string,
    viewerId: string | null,
  ): Promise<ProfileData> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_profile', {
      p_employee_id: employeeId,
      p_viewer_id: viewerId,
    });
    if (error) fail(error, 'Не удалось загрузить профиль.');
    if (!data) throw new Error('Профиль не найден.');
    return rewritePhotoUrls(data as ProfileData);
  },

  async createGoal(employeeId: string, input: GoalDraft): Promise<Goal> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('create_goal', {
      p_employee_id: employeeId,
      p_title: input.title,
      p_description: input.description,
      p_category: input.category,
      p_kind: input.kind,
      p_target_value: input.kind === 'numeric' ? input.targetValue : null,
      p_current_value: input.kind === 'numeric' ? input.currentValue : null,
      p_unit: input.kind === 'numeric' ? input.unit : '',
      p_steps: input.kind === 'checklist' ? input.steps : [],
      p_due_date: input.dueDate || null,
    });
    if (error) fail(error, 'Не удалось создать цель.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return data as Goal;
  },

  async updateGoalDetails(
    employeeId: string,
    goalId: string,
    input: GoalDraft,
  ): Promise<Goal> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('update_goal_details', {
      p_employee_id: employeeId,
      p_goal_id: goalId,
      p_title: input.title,
      p_description: input.description,
      p_category: input.category,
      p_target_value: input.kind === 'numeric' ? input.targetValue : null,
      p_unit: input.kind === 'numeric' ? input.unit : '',
      p_steps: input.kind === 'checklist' ? input.steps : [],
      p_due_date: input.dueDate || null,
    });
    if (error) fail(error, 'Не удалось сохранить цель.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return data as Goal;
  },

  async reportProgress(
    employeeId: string,
    goalId: string,
    input: ReportProgressInput,
  ): Promise<ReportProgressResult> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('report_progress', {
      p_employee_id: employeeId,
      p_goal_id: goalId,
      p_current_value: input.currentValue ?? null,
      p_steps: input.steps ?? null,
      p_note: input.note,
      p_mood: input.mood,
    });
    if (error) fail(error, 'Не удалось сохранить отчёт.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return rewritePhotoUrls(data as ReportProgressResult);
  },

  async deleteGoal(employeeId: string, goalId: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.rpc('delete_goal', {
      p_employee_id: employeeId,
      p_goal_id: goalId,
    });
    if (error) fail(error, 'Не удалось удалить цель.');
  },

  async toggleReaction(
    employeeId: string,
    updateId: string,
    kind: ReactionKind,
  ): Promise<ReactionToggleResult> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('toggle_reaction', {
      p_employee_id: employeeId,
      p_update_id: updateId,
      p_kind: kind,
    });
    if (error) fail(error, 'Не удалось поставить реакцию.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return rewritePhotoUrls(data as ReactionToggleResult);
  },

  async updateMyProfile(
    employeeId: string,
    input: UpdateProfileInput,
  ): Promise<PublicEmployee> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('update_my_profile', {
      p_employee_id: employeeId,
      p_position: input.position,
      p_about: input.about,
    });
    if (error) fail(error, 'Не удалось обновить профиль.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return rewritePhotoUrls(data as PublicEmployee);
  },

  admin: {
    async signIn(email: string, password: string): Promise<void> {
      const client = requireSupabase();
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) fail(error, 'Не удалось войти.');
    },

    async signOut(): Promise<void> {
      const client = requireSupabase();
      await client.auth.signOut();
    },

    async getSession(): Promise<AdminSession | null> {
      const client = requireSupabase();
      const { data, error } = await client.auth.getSession();
      if (error) return null;
      const email = data.session?.user.email;
      return email ? { email } : null;
    },

    async checkAccess(): Promise<boolean> {
      const client = requireSupabase();
      const { data, error } = await client.rpc('is_admin');
      if (error) return false;
      return Boolean(data);
    },

    async getData(): Promise<AdminData> {
      const client = requireSupabase();
      const [employeesResult, goalsResult, updatesResult, reactionsResult, settingsResult] =
        await Promise.all([
          client.from('employees').select('*').order('sort_order', { ascending: true }),
          client.from('goals').select('*').order('created_at', { ascending: false }),
          client
            .from('goal_updates')
            .select('*')
            .order('created_at', { ascending: false }),
          client.from('goal_reactions').select('update_id, employee_id, kind'),
          client.from('settings').select('*').eq('id', 1).single(),
        ]);

      if (employeesResult.error) {
        fail(employeesResult.error, 'Не удалось загрузить сотрудников.');
      }
      if (goalsResult.error) fail(goalsResult.error, 'Не удалось загрузить цели.');
      if (updatesResult.error) {
        fail(updatesResult.error, 'Не удалось загрузить отчёты.');
      }
      if (reactionsResult.error) {
        fail(reactionsResult.error, 'Не удалось загрузить реакции.');
      }
      if (settingsResult.error) {
        fail(settingsResult.error, 'Не удалось загрузить настройки.');
      }

      const employeeRows = (employeesResult.data ?? []) as EmployeeRow[];
      const goalRows = (goalsResult.data ?? []) as GoalRow[];
      const updateRows = (updatesResult.data ?? []) as UpdateRow[];
      const reactionRows = (reactionsResult.data ?? []) as ReactionRow[];
      const settingsRow = settingsResult.data as SettingsRow | null;
      if (!settingsRow) {
        throw new Error('Настройки не найдены. Выполните schema.sql в Supabase.');
      }

      const employeesById = new Map(employeeRows.map((row) => [row.id, row]));
      const goals = goalRows.map(mapGoal);
      const goalsById = new Map(goals.map((goal) => [goal.id, goal]));

      const countsByUpdate = new Map<string, ReactionCounts>();
      for (const row of reactionRows) {
        const counts = countsByUpdate.get(row.update_id) ?? emptyCounts();
        counts[row.kind] += 1;
        countsByUpdate.set(row.update_id, counts);
      }

      const updates: AdminUpdate[] = updateRows.map((row) => {
        const goal = goalsById.get(row.goal_id);
        const employee = employeesById.get(row.employee_id);
        return {
          id: row.id,
          goalId: row.goal_id,
          goalTitle: goal?.title ?? 'Цель',
          goalDescription: goal?.description ?? '',
          goalKind: goal?.kind ?? 'numeric',
          goalUnit: goal?.unit ?? '',
          category: goal?.category ?? 'personal',
          employeeId: row.employee_id,
          employeeName: employee?.full_name ?? 'Коллега',
          employeePosition: employee?.position ?? '',
          employeePhotoUrl: toDisplayPhotoUrl(employee?.photo_url),
          progress: Math.round(Number(row.progress) * 10000) / 10000,
          note: row.note ?? '',
          mood: row.mood,
          reactions: countsByUpdate.get(row.id) ?? emptyCounts(),
          myReactions: [],
          createdAt: row.created_at,
          isHidden: row.is_hidden,
        };
      });

      const rawReactions = reactionRows.map((row) => ({
        updateId: row.update_id,
        employeeId: row.employee_id,
        kind: row.kind,
      }));
      const hiddenGoalIds = new Set(
        goalRows.filter((row) => row.is_hidden).map((row) => row.id),
      );
      const visibleGoals = goals.filter((goal) => !hiddenGoalIds.has(goal.id));
      const visibleUpdates = updates.filter(
        (update) => !update.isHidden && !hiddenGoalIds.has(update.goalId),
      );

      const adminEmployees: AdminEmployee[] = employeeRows
        .slice()
        .sort(
          (a, b) =>
            a.sort_order - b.sort_order ||
            a.full_name.localeCompare(b.full_name, 'ru'),
        )
        .map((row) => {
          const stats = computeEmployeeStats(
            row.id,
            visibleGoals,
            visibleUpdates,
            rawReactions,
          );
          return {
            ...mapEmployee(row),
            isActive: row.is_active,
            sortOrder: row.sort_order,
            goalsTotal: stats.goalsTotal,
            goalsCompleted: stats.goalsCompleted,
            avgProgress: stats.avgProgress,
            updatesCount: stats.updatesCount,
            reactionsReceived: stats.reactionsReceived,
          };
        });

      const adminGoals: AdminGoal[] = goalRows.map((row) => {
        const goal = mapGoal(row);
        return {
          ...goal,
          employeeName: employeesById.get(row.employee_id)?.full_name ?? 'Коллега',
          isHidden: row.is_hidden,
          updatesCount: updateRows.filter((update) => update.goal_id === row.id)
            .length,
        };
      });

      return {
        employees: adminEmployees,
        goals: adminGoals,
        updates,
        settings: mapSettings(settingsRow),
      };
    },

    async createEmployee(input: EmployeeInput): Promise<AdminEmployee> {
      const client = requireSupabase();
      const { data, error } = await client
        .from('employees')
        .insert({
          full_name: input.fullName.trim(),
          position: input.position.trim(),
          about: input.about.trim(),
          photo_url: toCanonicalPhotoUrl(input.photoUrl),
          is_active: input.isActive,
          sort_order: input.sortOrder,
        })
        .select('*')
        .single();
      if (error) fail(error, 'Не удалось добавить сотрудника.');
      const row = data as EmployeeRow;
      return {
        ...mapEmployee(row),
        isActive: row.is_active,
        sortOrder: row.sort_order,
        goalsTotal: 0,
        goalsCompleted: 0,
        avgProgress: 0,
        updatesCount: 0,
        reactionsReceived: 0,
      };
    },

    async updateEmployee(id: string, input: EmployeeInput): Promise<AdminEmployee> {
      const client = requireSupabase();
      const { data, error } = await client
        .from('employees')
        .update({
          full_name: input.fullName.trim(),
          position: input.position.trim(),
          about: input.about.trim(),
          photo_url: toCanonicalPhotoUrl(input.photoUrl),
          is_active: input.isActive,
          sort_order: input.sortOrder,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) fail(error, 'Не удалось сохранить сотрудника.');
      const row = data as EmployeeRow;
      return {
        ...mapEmployee(row),
        isActive: row.is_active,
        sortOrder: row.sort_order,
        goalsTotal: 0,
        goalsCompleted: 0,
        avgProgress: 0,
        updatesCount: 0,
        reactionsReceived: 0,
      };
    },

    async deleteEmployee(id: string): Promise<void> {
      const client = requireSupabase();
      const { error } = await client.from('employees').delete().eq('id', id);
      if (error) fail(error, 'Не удалось удалить сотрудника.');
    },

    async uploadPhoto(employeeId: string, file: File): Promise<string> {
      const client = requireSupabase();
      const blob = await compressImage(file, { maxSize: 640, quality: 0.82 });
      const path = `${employeeId}/${Date.now()}.jpg`;
      const { error } = await client.storage.from('avatars').upload(path, blob, {
        contentType: 'image/jpeg',
        cacheControl: '31536000',
        upsert: true,
      });
      if (error) fail(error, 'Не удалось загрузить фото.');
      const { data } = client.storage.from('avatars').getPublicUrl(path);
      return toDisplayPhotoUrl(data.publicUrl) ?? data.publicUrl;
    },

    async bulkCreateEmployees(inputs) {
      const client = requireSupabase();
      if (inputs.length === 0) return 0;
      const [lastResult, existingResult] = await Promise.all([
        client
          .from('employees')
          .select('sort_order')
          .order('sort_order', { ascending: false })
          .limit(1),
        client.from('employees').select('full_name'),
      ]);
      if (lastResult.error) fail(lastResult.error, 'Не удалось подготовить импорт.');
      if (existingResult.error) {
        fail(existingResult.error, 'Не удалось проверить существующих сотрудников.');
      }
      const existing = new Set(
        ((existingResult.data ?? []) as Array<{ full_name: string }>).map((row) =>
          row.full_name.trim().toLowerCase(),
        ),
      );
      let order =
        ((lastResult.data as Array<{ sort_order: number }> | null)?.[0]
          ?.sort_order ?? 0) + 1;
      const seen = new Set<string>();
      const rows = inputs
        .filter((input) => input.fullName.trim().length >= 2)
        .filter((input) => {
          const key = input.fullName.trim().toLowerCase();
          if (existing.has(key) || seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map((input) => ({
          full_name: input.fullName.trim(),
          position: input.position.trim(),
          about: input.about.trim(),
          photo_url: null,
          is_active: true,
          sort_order: order++,
        }));
      if (rows.length === 0) return 0;
      const { data, error } = await client.from('employees').insert(rows).select('id');
      if (error) fail(error, 'Не удалось импортировать сотрудников.');
      return (data as Array<{ id: string }> | null)?.length ?? 0;
    },

    async setGoalHidden(id: string, hidden: boolean): Promise<void> {
      const client = requireSupabase();
      const { error } = await client
        .from('goals')
        .update({ is_hidden: hidden })
        .eq('id', id);
      if (error) fail(error, 'Не удалось изменить видимость цели.');
    },

    async deleteGoal(id: string): Promise<void> {
      const client = requireSupabase();
      const { error } = await client.from('goals').delete().eq('id', id);
      if (error) fail(error, 'Не удалось удалить цель.');
    },

    async setUpdateHidden(id: string, hidden: boolean): Promise<void> {
      const client = requireSupabase();
      const { error } = await client
        .from('goal_updates')
        .update({ is_hidden: hidden })
        .eq('id', id);
      if (error) fail(error, 'Не удалось изменить видимость отчёта.');
    },

    async deleteUpdate(id: string): Promise<void> {
      const client = requireSupabase();
      const { error } = await client.from('goal_updates').delete().eq('id', id);
      if (error) fail(error, 'Не удалось удалить отчёт.');
    },

    async updateSettings(settings: Settings): Promise<Settings> {
      const client = requireSupabase();
      const { data, error } = await client
        .from('settings')
        .update({
          event_title: settings.eventTitle.trim(),
          event_tagline: settings.eventTagline.trim(),
          season_year: settings.seasonYear,
          finale_at: settings.finaleAt,
          max_goals_per_user: settings.maxGoalsPerUser,
          team_goal: settings.teamGoal,
          finale_mode: settings.finaleMode,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1)
        .select('*')
        .single();
      if (error) fail(error, 'Не удалось сохранить настройки.');
      return mapSettings(data as SettingsRow);
    },

    async resetDemo(): Promise<void> {
      throw new Error('Сброс демо-данных доступен только в демо-режиме.');
    },
  },
};

import { DEMO_ADMIN_PASSWORD } from '../config';
import { CATEGORY_IDS, CATEGORY_MAP } from '../data/categories';
import {
  createDemoDb,
  type DemoDb,
  type DemoEmployee,
  type DemoGoal,
  type DemoUpdate,
} from '../data/demoSeed';
import {
  computeEmployeeStats,
  reactionCounts,
  runnerFromEmployee,
  withComputedGoal,
} from './logic';
import { compressImageToDataUrl } from './image';
import { newId } from './format';
import type {
  AdminData,
  AdminEmployee,
  AdminGoal,
  AdminSession,
  AdminUpdate,
  AppApi,
  AppState,
  EmployeeInput,
  EmployeeStats,
  FeedParams,
  FeedResult,
  Goal,
  GoalDraft,
  GoalStep,
  GoalUpdate,
  ProfileData,
  PublicBootstrap,
  PublicEmployee,
  ReactionKind,
  ReactionToggleResult,
  ReportProgressInput,
  ReportProgressResult,
  Runner,
  Settings,
  UpdateProfileInput,
} from '../types';

const DB_KEY = 'zabeg-2027-demo-db-v1';
const ADMIN_KEY = 'zabeg-2027-demo-admin';

let memoryDb: DemoDb | null = null;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function loadDb(): DemoDb {
  if (memoryDb) return memoryDb;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDb;
      if (parsed && Array.isArray(parsed.employees) && parsed.settings) {
        memoryDb = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore broken storage
  }
  memoryDb = createDemoDb();
  saveDb(memoryDb);
  return memoryDb;
}

function saveDb(db: DemoDb): void {
  memoryDb = db;
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Если localStorage переполнен или недоступен — работаем в памяти.
  }
}

function delay(ms = 90): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function toPublicEmployee(employee: DemoEmployee): PublicEmployee {
  return {
    id: employee.id,
    fullName: employee.fullName,
    position: employee.position,
    about: employee.about,
    photoUrl: employee.photoUrl,
  };
}

function toGoal(goal: DemoGoal): Goal {
  const { isHidden: _isHidden, ...rest } = goal;
  return withComputedGoal(rest);
}

function toDemoEmployeeInput(input: EmployeeInput): Pick<
  DemoEmployee,
  'fullName' | 'position' | 'about' | 'photoUrl' | 'isActive' | 'sortOrder'
> {
  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 120) {
    throw new Error('ФИО должно быть от 2 до 120 символов.');
  }
  return {
    fullName,
    position: input.position.trim().slice(0, 120),
    about: input.about.trim().slice(0, 300),
    photoUrl: input.photoUrl,
    isActive: input.isActive,
    sortOrder: input.sortOrder,
  };
}

function visibleGoals(db: DemoDb): Goal[] {
  return db.goals.filter((goal) => !goal.isHidden).map(toGoal);
}

function visibleUpdateList(db: DemoDb): GoalUpdate[] {
  return db.updates
    .filter((update) => {
      if (update.isHidden) return false;
      const goal = db.goals.find((item) => item.id === update.goalId);
      return Boolean(goal && !goal.isHidden);
    })
    .map((update) => enrichUpdate(db, update, null));
}

function statsForEmployee(db: DemoDb, employeeId: string): EmployeeStats {
  const goals = visibleGoals(db);
  const updates = visibleUpdateList(db);
  const reactions = db.reactions;
  return computeEmployeeStats(employeeId, goals, updates, reactions);
}

function runnerForEmployee(db: DemoDb, employee: DemoEmployee): Runner {
  return runnerFromEmployee(
    { ...toPublicEmployee(employee), sortOrder: employee.sortOrder },
    statsForEmployee(db, employee.id),
  );
}

function enrichUpdate(
  db: DemoDb,
  update: DemoUpdate,
  viewerId: string | null,
): GoalUpdate {
  const goal = db.goals.find((item) => item.id === update.goalId);
  const employee = db.employees.find((item) => item.id === update.employeeId);
  const counts = reactionCounts(
    update.id,
    db.reactions.map((reaction) => ({
      updateId: reaction.updateId,
      employeeId: reaction.employeeId,
      kind: reaction.kind,
    })),
  );
  const myReactions = viewerId
    ? db.reactions
        .filter(
          (reaction) =>
            reaction.updateId === update.id &&
            reaction.employeeId === viewerId,
        )
        .map((reaction) => reaction.kind)
    : [];
  return {
    id: update.id,
    goalId: update.goalId,
    goalTitle: goal?.title ?? 'Цель',
    goalDescription: goal?.description ?? '',
    goalKind: goal?.kind ?? 'numeric',
    goalUnit: goal?.unit ?? '',
    category: goal?.category ?? 'personal',
    employeeId: update.employeeId,
    employeeName: employee?.fullName ?? 'Коллега',
    employeePosition: employee?.position ?? '',
    employeePhotoUrl: employee?.photoUrl ?? null,
    progress: round4(update.progress),
    note: update.note,
    mood: update.mood,
    reactions: counts,
    myReactions,
    createdAt: update.createdAt,
  };
}

function sortedUpdates(db: DemoDb): DemoUpdate[] {
  return db.updates
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function filterUpdates(db: DemoDb, filter: string | null | undefined): DemoUpdate[] {
  const visible = sortedUpdates(db).filter((update) => {
    if (update.isHidden) return false;
    const goal = db.goals.find((item) => item.id === update.goalId);
    const employee = db.employees.find((item) => item.id === update.employeeId);
    return Boolean(goal && !goal.isHidden && employee?.isActive);
  });
  const value = filter && filter !== 'all' ? filter : null;
  if (!value) return visible;
  if (
    ![
      'finishes',
      'professional',
      'personal',
      ...CATEGORY_IDS,
    ].includes(value)
  ) {
    throw new Error('Неизвестный фильтр ленты.');
  }
  return visible.filter((update) => {
    const goal = db.goals.find((item) => item.id === update.goalId);
    if (!goal) return false;
    if (value === 'finishes') return update.progress >= 1;
    if (value === 'professional') {
      return CATEGORY_MAP[goal.category].group === 'professional';
    }
    if (value === 'personal') {
      return CATEGORY_MAP[goal.category].group === 'personal';
    }
    return goal.category === value;
  });
}

function validateAndNormalizeSteps(steps: GoalStep[] | null | undefined): GoalStep[] {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new Error('Добавьте хотя бы один этап цели.');
  }
  if (steps.length > 20) {
    throw new Error('В чек-листе должно быть от 1 до 20 этапов.');
  }
  const normalized = steps.map((step) => ({
    id: step.id || newId(),
    text: (step.text ?? '').trim().slice(0, 160),
    done: Boolean(step.done),
  }));
  if (normalized.some((step) => step.text.length === 0)) {
    throw new Error('У каждого этапа должно быть название.');
  }
  return normalized;
}

function validateGoalDraft(draft: GoalDraft) {
  const title = draft.title.trim();
  if (title.length < 2 || title.length > 160) {
    throw new Error('Название цели должно быть от 2 до 160 символов.');
  }
  const description = draft.description.trim();
  if (description.length > 500) {
    throw new Error('Описание цели слишком длинное (максимум 500 символов).');
  }
  if (!CATEGORY_IDS.includes(draft.category)) {
    throw new Error('Неизвестная категория цели.');
  }
  if (draft.kind !== 'numeric' && draft.kind !== 'checklist') {
    throw new Error('Неизвестный тип цели.');
  }
  if (draft.kind === 'numeric') {
    if (!Number.isFinite(draft.targetValue) || draft.targetValue <= 0) {
      throw new Error('Цель должна быть больше нуля.');
    }
    if (!Number.isFinite(draft.currentValue) || draft.currentValue < 0) {
      throw new Error('Текущее значение не может быть отрицательным.');
    }
    if (draft.currentValue > draft.targetValue) {
      throw new Error('Текущее значение не может быть больше цели.');
    }
  }
  const steps =
    draft.kind === 'checklist' ? validateAndNormalizeSteps(draft.steps) : [];
  return { title, description, steps };
}

function defaultSettings(): Settings {
  return {
    eventTitle: 'Забег 2027',
    eventTagline: 'Год личных рекордов',
    seasonYear: 2027,
    finaleAt: '2027-12-25T15:00:00+00:00',
    maxGoalsPerUser: 8,
    teamGoal: 50,
    finaleMode: false,
  };
}

function getDemoAdminEmail(): string | null {
  try {
    return localStorage.getItem(ADMIN_KEY);
  } catch {
    return null;
  }
}

function setDemoAdminEmail(email: string | null): void {
  try {
    if (email) localStorage.setItem(ADMIN_KEY, email);
    else localStorage.removeItem(ADMIN_KEY);
  } catch {
    // ignore
  }
}

function getTeam(db: DemoDb, activeEmployees: DemoEmployee[]) {
  const activeIds = new Set(activeEmployees.map((item) => item.id));
  const activeGoals = db.goals.filter(
    (goal) => !goal.isHidden && activeIds.has(goal.employeeId),
  );
  const goalIds = new Set(activeGoals.map((goal) => goal.id));
  const activeUpdates = db.updates.filter(
    (update) =>
      !update.isHidden &&
      goalIds.has(update.goalId) &&
      activeIds.has(update.employeeId),
  );
  const updateIds = new Set(activeUpdates.map((update) => update.id));
  const activeReactions = db.reactions.filter((reaction) =>
    updateIds.has(reaction.updateId),
  );
  return {
    totalGoals: activeGoals.length,
    completedGoals: activeGoals.filter((goal) => toGoal(goal).isCompleted).length,
    totalUpdates: activeUpdates.length,
    totalReactions: activeReactions.length,
    totalEmployees: activeEmployees.length,
    teamGoal: db.settings.teamGoal,
  };
}

function getPublicBootstrap(db: DemoDb): PublicBootstrap {
  const active = db.employees
    .filter((employee) => employee.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName, 'ru'));
  const runners = active.map((employee) => runnerForEmployee(db, employee));
  const team = getTeam(db, active);
  const recentUpdates = sortedUpdates(db)
    .filter((update) => {
      if (update.isHidden) return false;
      const goal = db.goals.find((item) => item.id === update.goalId);
      const employee = db.employees.find((item) => item.id === update.employeeId);
      return Boolean(goal && !goal.isHidden && employee?.isActive);
    })
    .slice(0, 6)
    .map((update) => enrichUpdate(db, update, null));
  return {
    settings: clone(db.settings),
    employees: active.map(toPublicEmployee),
    runners,
    recentUpdates,
    totalGoals: team.totalGoals,
    completedGoals: team.completedGoals,
    totalUpdates: team.totalUpdates,
    totalReactions: team.totalReactions,
    totalEmployees: active.length,
    phase: db.settings.finaleMode ? 'finale' : 'active',
    serverNow: new Date().toISOString(),
  };
}

function getState(db: DemoDb, employeeId: string): AppState {
  const me = db.employees.find((item) => item.id === employeeId && item.isActive);
  if (!me) throw new Error('Бегун не найден. Выберите себя заново.');
  const active = db.employees
    .filter((employee) => employee.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName, 'ru'));
  const myGoals = db.goals
    .filter((goal) => goal.employeeId === employeeId && !goal.isHidden)
    .map(toGoal)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.title.localeCompare(b.title, 'ru'));
  const recentUpdates = sortedUpdates(db)
    .filter((update) => {
      if (update.isHidden) return false;
      const goal = db.goals.find((item) => item.id === update.goalId);
      const employee = db.employees.find((item) => item.id === update.employeeId);
      return Boolean(goal && !goal.isHidden && employee?.isActive);
    })
    .slice(0, 12)
    .map((update) => enrichUpdate(db, update, employeeId));
  return {
    me: toPublicEmployee(me),
    settings: clone(db.settings),
    phase: db.settings.finaleMode ? 'finale' : 'active',
    myGoals,
    runners: active.map((employee) => runnerForEmployee(db, employee)),
    myStats: statsForEmployee(db, employeeId),
    team: getTeam(db, active),
    recentUpdates,
    serverNow: new Date().toISOString(),
  };
}

function getFeed(
  db: DemoDb,
  viewerId: string | null,
  params: FeedParams = {},
): FeedResult {
  const limit = Math.min(Math.max(params.limit ?? 20, 1), 50);
  const offset = Math.max(params.offset ?? 0, 0);
  const filtered = filterUpdates(db, params.filter ?? null);
  const items = filtered
    .slice(offset, offset + limit)
    .map((update) => enrichUpdate(db, update, viewerId));
  return {
    items,
    total: filtered.length,
    hasMore: offset + items.length < filtered.length,
  };
}

function getProfile(
  db: DemoDb,
  employeeId: string,
  viewerId: string | null,
): ProfileData {
  const employee = db.employees.find((item) => item.id === employeeId && item.isActive);
  if (!employee) throw new Error('Бегун не найден.');
  const goals = db.goals
    .filter((goal) => goal.employeeId === employeeId && !goal.isHidden)
    .map(toGoal)
    .sort(
      (a, b) =>
        Number(a.isCompleted) - Number(b.isCompleted) ||
        b.progress - a.progress ||
        a.createdAt.localeCompare(b.createdAt),
    );
  const updates = sortedUpdates(db)
    .filter((update) => {
      if (update.employeeId !== employeeId || update.isHidden) return false;
      const goal = db.goals.find((item) => item.id === update.goalId);
      return Boolean(goal && !goal.isHidden);
    })
    .slice(0, 30)
    .map((update) => enrichUpdate(db, update, viewerId));
  return {
    employee: toPublicEmployee(employee),
    stats: statsForEmployee(db, employeeId),
    goals,
    updates,
  };
}

function validateSettings(settings: Settings): Settings {
  const eventTitle = settings.eventTitle.trim();
  if (eventTitle.length < 2 || eventTitle.length > 120) {
    throw new Error('Название события должно быть от 2 до 120 символов.');
  }
  const eventTagline = settings.eventTagline.trim().slice(0, 160);
  const finaleAt = new Date(settings.finaleAt);
  if (Number.isNaN(finaleAt.getTime())) {
    throw new Error('Некорректная дата финала.');
  }
  if (!Number.isInteger(settings.maxGoalsPerUser) || settings.maxGoalsPerUser < 1 || settings.maxGoalsPerUser > 50) {
    throw new Error('Лимит целей должен быть от 1 до 50.');
  }
  if (!Number.isInteger(settings.teamGoal) || settings.teamGoal < 1 || settings.teamGoal > 10000) {
    throw new Error('Командная цель должна быть от 1 до 10000.');
  }
  return {
    ...settings,
    eventTitle,
    eventTagline,
    seasonYear: Math.trunc(settings.seasonYear) || 2027,
    finaleAt: finaleAt.toISOString(),
  };
}

function buildAdminData(db: DemoDb): AdminData {
  const visible = visibleGoals(db);
  const visibleUpdates = visibleUpdateList(db);
  const employees: AdminEmployee[] = db.employees
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName, 'ru'))
    .map((employee) => {
      const stats = computeEmployeeStats(employee.id, visible, visibleUpdates, db.reactions);
      return {
        ...toPublicEmployee(employee),
        isActive: employee.isActive,
        sortOrder: employee.sortOrder,
        goalsTotal: stats.goalsTotal,
        goalsCompleted: stats.goalsCompleted,
        avgProgress: stats.avgProgress,
        updatesCount: stats.updatesCount,
        reactionsReceived: stats.reactionsReceived,
      };
    });
  const goals: AdminGoal[] = db.goals
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((goal) => {
      const employee = db.employees.find((item) => item.id === goal.employeeId);
      return {
        ...toGoal(goal),
        employeeName: employee?.fullName ?? 'Коллега',
        isHidden: goal.isHidden,
        updatesCount: db.updates.filter((update) => update.goalId === goal.id).length,
      };
    });
  const updates: AdminUpdate[] = sortedUpdates(db).map((update) => {
    const base = enrichUpdate(db, update, null);
    return { ...base, isHidden: update.isHidden };
  });
  return {
    employees,
    goals,
    updates,
    settings: clone(db.settings),
  };
}

export const localApi: AppApi = {
  mode: 'demo',

  async getPublicBootstrap(): Promise<PublicBootstrap> {
    await delay();
    return getPublicBootstrap(loadDb());
  },

  async getState(employeeId: string): Promise<AppState> {
    await delay();
    return getState(loadDb(), employeeId);
  },

  async getFeed(viewerId: string | null, params: FeedParams = {}): Promise<FeedResult> {
    await delay();
    return getFeed(loadDb(), viewerId, params);
  },

  async getProfile(employeeId: string, viewerId: string | null): Promise<ProfileData> {
    await delay();
    return getProfile(loadDb(), employeeId, viewerId);
  },

  async createGoal(employeeId: string, input: GoalDraft): Promise<Goal> {
    await delay();
    const db = loadDb();
    const employee = db.employees.find((item) => item.id === employeeId && item.isActive);
    if (!employee) throw new Error('Бегун не найден. Выберите себя заново.');
    if (db.settings.finaleMode) {
      throw new Error('Забег завершён: финальные итоги уже подведены.');
    }
    const count = db.goals.filter(
      (goal) => goal.employeeId === employeeId && !goal.isHidden,
    ).length;
    if (count >= db.settings.maxGoalsPerUser) {
      throw new Error(`Можно поставить не больше ${db.settings.maxGoalsPerUser} целей.`);
    }
    const { title, description, steps } = validateGoalDraft(input);
    const now = new Date().toISOString();
    const kind = input.kind;
    const goalId = newId();
    const goal: DemoGoal = withComputedGoal({
      id: goalId,
      employeeId,
      title,
      description,
      category: input.category,
      kind,
      targetValue: kind === 'numeric' ? input.targetValue : steps.length,
      currentValue:
        kind === 'numeric'
          ? input.currentValue
          : steps.filter((step) => step.done).length,
      unit: kind === 'numeric' ? input.unit.trim().slice(0, 30) : '',
      steps,
      dueDate: input.dueDate || null,
      progress: 0,
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    }) as DemoGoal;
    db.goals.push({ ...goal, isHidden: false });
    saveDb(db);
    return toGoal(db.goals[db.goals.length - 1]);
  },

  async updateGoalDetails(
    employeeId: string,
    goalId: string,
    input: GoalDraft,
  ): Promise<Goal> {
    await delay();
    const db = loadDb();
    if (db.settings.finaleMode) {
      throw new Error('Забег завершён: финальные итоги уже подведены.');
    }
    const goal = db.goals.find(
      (item) =>
        item.id === goalId && item.employeeId === employeeId && !item.isHidden,
    );
    if (!goal) throw new Error('Цель не найдена.');
    const { title, description, steps } = validateGoalDraft({
      ...input,
      kind: goal.kind,
      targetValue: input.targetValue,
      currentValue: input.currentValue,
    });
    if (goal.kind === 'numeric') {
      if (input.targetValue < goal.currentValue) {
        throw new Error('Новая цель не может быть меньше уже достигнутого значения.');
      }
      goal.targetValue = input.targetValue;
      goal.unit = input.unit.trim().slice(0, 30);
    } else {
      goal.steps = steps;
      goal.targetValue = steps.length;
      goal.currentValue = steps.filter((step) => step.done).length;
    }
    goal.title = title;
    goal.description = description;
    goal.category = input.category;
    goal.dueDate = input.dueDate || null;
    goal.updatedAt = new Date().toISOString();
    Object.assign(goal, withComputedGoal(goal));
    saveDb(db);
    return toGoal(goal);
  },

  async reportProgress(
    employeeId: string,
    goalId: string,
    input: ReportProgressInput,
  ): Promise<ReportProgressResult> {
    await delay();
    const db = loadDb();
    if (db.settings.finaleMode) {
      throw new Error('Забег завершён: финальные итоги уже подведены.');
    }
    const goal = db.goals.find(
      (item) =>
        item.id === goalId && item.employeeId === employeeId && !item.isHidden,
    );
    if (!goal) throw new Error('Цель не найдена.');
    const note = (input.note ?? '').trim();
    if (note.length > 500) {
      throw new Error('Комментарий слишком длинный (максимум 500 символов).');
    }
    const before = goal.progress;
    if (goal.kind === 'numeric') {
      if (input.currentValue === null || input.currentValue === undefined) {
        throw new Error('Укажите текущее значение.');
      }
      if (!Number.isFinite(input.currentValue) || input.currentValue < 0) {
        throw new Error('Текущее значение не может быть отрицательным.');
      }
      if (input.currentValue > goal.targetValue) {
        throw new Error(`Значение не может быть больше цели (${goal.targetValue}).`);
      }
      goal.currentValue = input.currentValue;
    } else {
      if (!input.steps) throw new Error('Передайте этапы цели.');
      const steps = validateAndNormalizeSteps(input.steps);
      goal.steps = steps;
      goal.targetValue = steps.length;
      goal.currentValue = steps.filter((step) => step.done).length;
    }
    goal.updatedAt = new Date().toISOString();
    Object.assign(goal, withComputedGoal(goal));
    const after = goal.progress;
    if (round4(after) === round4(before) && note === '') {
      throw new Error('Прогресс не изменился. Измените значение или добавьте комментарий.');
    }
    const update: DemoUpdate = {
      id: newId(),
      goalId: goal.id,
      employeeId,
      progress: round4(after),
      note,
      mood: input.mood,
      isHidden: false,
      createdAt: new Date().toISOString(),
    };
    db.updates.push(update);
    saveDb(db);
    return {
      goal: toGoal(goal),
      update: enrichUpdate(db, update, employeeId),
      progressBefore: round4(before),
      progressAfter: round4(after),
      completedNow: after >= 1 && before < 1,
    };
  },

  async deleteGoal(employeeId: string, goalId: string): Promise<void> {
    await delay();
    const db = loadDb();
    if (db.settings.finaleMode) {
      throw new Error('Забег завершён: финальные итоги уже подведены.');
    }
    const index = db.goals.findIndex(
      (item) =>
        item.id === goalId && item.employeeId === employeeId && !item.isHidden,
    );
    if (index === -1) throw new Error('Цель не найдена.');
    const updateIds = new Set(
      db.updates
        .filter((update) => update.goalId === goalId)
        .map((update) => update.id),
    );
    db.goals.splice(index, 1);
    db.updates = db.updates.filter((update) => update.goalId !== goalId);
    db.reactions = db.reactions.filter(
      (reaction) => !updateIds.has(reaction.updateId),
    );
    saveDb(db);
  },

  async toggleReaction(
    employeeId: string,
    updateId: string,
    kind: ReactionKind,
  ): Promise<ReactionToggleResult> {
    await delay(50);
    const db = loadDb();
    const employee = db.employees.find((item) => item.id === employeeId && item.isActive);
    if (!employee) throw new Error('Бегун не найден. Выберите себя заново.');
    if (!['clap', 'fire', 'muscle', 'heart'].includes(kind)) {
      throw new Error('Неизвестная реакция.');
    }
    const update = db.updates.find((item) => item.id === updateId);
    const goal = update ? db.goals.find((item) => item.id === update.goalId) : null;
    if (!update || update.isHidden || !goal || goal.isHidden) {
      throw new Error('Отчёт не найден.');
    }
    if (update.employeeId === employeeId) {
      throw new Error('Нельзя поддерживать самого себя — поддержите коллегу.');
    }
    const index = db.reactions.findIndex(
      (item) =>
        item.updateId === updateId &&
        item.employeeId === employeeId &&
        item.kind === kind,
    );
    let active: boolean;
    if (index >= 0) {
      db.reactions.splice(index, 1);
      active = false;
    } else {
      db.reactions.push({
        updateId,
        employeeId,
        kind,
        createdAt: new Date().toISOString(),
      });
      active = true;
    }
    saveDb(db);
    return {
      updateId,
      kind,
      active,
      update: enrichUpdate(db, update, employeeId),
    };
  },

  async updateMyProfile(
    employeeId: string,
    input: UpdateProfileInput,
  ): Promise<PublicEmployee> {
    await delay();
    const db = loadDb();
    const employee = db.employees.find((item) => item.id === employeeId && item.isActive);
    if (!employee) throw new Error('Бегун не найден. Выберите себя заново.');
    employee.position = (input.position ?? '').trim().slice(0, 120);
    employee.about = (input.about ?? '').trim().slice(0, 300);
    saveDb(db);
    return toPublicEmployee(employee);
  },

  admin: {
    async signIn(email: string, password: string): Promise<void> {
      await delay(200);
      const clean = email.trim();
      if (!clean.includes('@')) throw new Error('Введите email.');
      if (password !== DEMO_ADMIN_PASSWORD) {
        throw new Error(`Неверный пароль. В демо-режиме пароль — ${DEMO_ADMIN_PASSWORD}.`);
      }
      setDemoAdminEmail(clean);
    },

    async signOut(): Promise<void> {
      setDemoAdminEmail(null);
    },

    async getSession(): Promise<AdminSession | null> {
      const email = getDemoAdminEmail();
      return email ? { email } : null;
    },

    async checkAccess(): Promise<boolean> {
      return Boolean(getDemoAdminEmail());
    },

    async getData(): Promise<AdminData> {
      await delay();
      return buildAdminData(loadDb());
    },

    async createEmployee(input: EmployeeInput): Promise<AdminEmployee> {
      await delay();
      const db = loadDb();
      const data = toDemoEmployeeInput(input);
      if (
        db.employees.some(
          (item) => item.fullName.toLowerCase() === data.fullName.toLowerCase(),
        )
      ) {
        throw new Error('Сотрудник с таким именем уже есть.');
      }
      const employee: DemoEmployee = {
        id: newId(),
        ...data,
      };
      db.employees.push(employee);
      saveDb(db);
      return {
        ...toPublicEmployee(employee),
        isActive: employee.isActive,
        sortOrder: employee.sortOrder,
        goalsTotal: 0,
        goalsCompleted: 0,
        avgProgress: 0,
        updatesCount: 0,
        reactionsReceived: 0,
      };
    },

    async updateEmployee(id: string, input: EmployeeInput): Promise<AdminEmployee> {
      await delay();
      const db = loadDb();
      const employee = db.employees.find((item) => item.id === id);
      if (!employee) throw new Error('Сотрудник не найден.');
      const data = toDemoEmployeeInput(input);
      if (
        db.employees.some(
          (item) =>
            item.id !== id &&
            item.fullName.toLowerCase() === data.fullName.toLowerCase(),
        )
      ) {
        throw new Error('Сотрудник с таким именем уже есть.');
      }
      Object.assign(employee, data);
      saveDb(db);
      const stats = statsForEmployee(db, id);
      return {
        ...toPublicEmployee(employee),
        isActive: employee.isActive,
        sortOrder: employee.sortOrder,
        goalsTotal: stats.goalsTotal,
        goalsCompleted: stats.goalsCompleted,
        avgProgress: stats.avgProgress,
        updatesCount: stats.updatesCount,
        reactionsReceived: stats.reactionsReceived,
      };
    },

    async deleteEmployee(id: string): Promise<void> {
      await delay();
      const db = loadDb();
      if (!db.employees.some((item) => item.id === id)) {
        throw new Error('Сотрудник не найден.');
      }
      const goalIds = new Set(
        db.goals.filter((goal) => goal.employeeId === id).map((goal) => goal.id),
      );
      const updateIds = new Set(
        db.updates
          .filter(
            (update) => update.employeeId === id || goalIds.has(update.goalId),
          )
          .map((update) => update.id),
      );
      db.employees = db.employees.filter((item) => item.id !== id);
      db.goals = db.goals.filter((goal) => goal.employeeId !== id);
      db.updates = db.updates.filter(
        (update) =>
          update.employeeId !== id && !goalIds.has(update.goalId),
      );
      db.reactions = db.reactions.filter(
        (reaction) =>
          reaction.employeeId !== id && !updateIds.has(reaction.updateId),
      );
      saveDb(db);
    },

    async uploadPhoto(_employeeId: string, file: File): Promise<string> {
      return compressImageToDataUrl(file, { maxSize: 640, quality: 0.82 });
    },

    async bulkCreateEmployees(inputs) {
      await delay(200);
      const db = loadDb();
      const existing = new Set(
        db.employees.map((item) => item.fullName.trim().toLowerCase()),
      );
      let order =
        (db.employees.reduce((max, item) => Math.max(max, item.sortOrder), 0) ?? 0) + 1;
      let created = 0;
      for (const input of inputs) {
        const fullName = input.fullName.trim();
        if (fullName.length < 2) continue;
        const key = fullName.toLowerCase();
        if (existing.has(key)) continue;
        existing.add(key);
        db.employees.push({
          id: newId(),
          fullName,
          position: input.position.trim().slice(0, 120),
          about: input.about.trim().slice(0, 300),
          photoUrl: null,
          isActive: true,
          sortOrder: order,
        });
        order += 1;
        created += 1;
      }
      saveDb(db);
      return created;
    },

    async setGoalHidden(id: string, hidden: boolean): Promise<void> {
      await delay();
      const db = loadDb();
      const goal = db.goals.find((item) => item.id === id);
      if (!goal) throw new Error('Цель не найдена.');
      goal.isHidden = hidden;
      saveDb(db);
    },

    async deleteGoal(id: string): Promise<void> {
      await delay();
      const db = loadDb();
      if (!db.goals.some((item) => item.id === id)) {
        throw new Error('Цель не найдена.');
      }
      const updateIds = new Set(
        db.updates
          .filter((update) => update.goalId === id)
          .map((update) => update.id),
      );
      db.goals = db.goals.filter((goal) => goal.id !== id);
      db.updates = db.updates.filter((update) => update.goalId !== id);
      db.reactions = db.reactions.filter(
        (reaction) => !updateIds.has(reaction.updateId),
      );
      saveDb(db);
    },

    async setUpdateHidden(id: string, hidden: boolean): Promise<void> {
      await delay();
      const db = loadDb();
      const update = db.updates.find((item) => item.id === id);
      if (!update) throw new Error('Отчёт не найден.');
      update.isHidden = hidden;
      saveDb(db);
    },

    async deleteUpdate(id: string): Promise<void> {
      await delay();
      const db = loadDb();
      if (!db.updates.some((item) => item.id === id)) {
        throw new Error('Отчёт не найден.');
      }
      db.updates = db.updates.filter((update) => update.id !== id);
      db.reactions = db.reactions.filter(
        (reaction) => reaction.updateId !== id,
      );
      saveDb(db);
    },

    async updateSettings(settings: Settings): Promise<Settings> {
      await delay();
      const db = loadDb();
      db.settings = validateSettings(settings);
      saveDb(db);
      return clone(db.settings);
    },

    async resetDemo(): Promise<void> {
      await delay();
      try {
        localStorage.removeItem(DB_KEY);
      } catch {
        // ignore
      }
      memoryDb = createDemoDb();
      saveDb(memoryDb);
    },
  },
};

// Экспортируем для проверок в тестах/консоли.
export const demoDefaults = { defaultSettings };

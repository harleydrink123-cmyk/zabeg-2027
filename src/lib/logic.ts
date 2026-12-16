import { CATEGORY_MAP } from '../data/categories';
import type {
  BadgeId,
  EmployeeStats,
  Goal,
  GoalStep,
  GoalUpdate,
  PublicEmployee,
  ReactionCounts,
  ReactionKind,
  Runner,
} from '../types';

export function computeGoalProgress(goal: Goal): number {
  if (goal.kind === 'numeric') {
    if (!goal.targetValue || goal.targetValue <= 0) return 0;
    return Math.min(1, Math.max(0, goal.currentValue / goal.targetValue));
  }
  const steps = goal.steps ?? [];
  if (steps.length === 0) return 0;
  const done = steps.filter((step) => step.done).length;
  return Math.min(1, Math.max(0, done / steps.length));
}

export function withComputedGoal(goal: Goal): Goal {
  const progress = computeGoalProgress(goal);
  const isChecklist = goal.kind === 'checklist';
  const steps = isChecklist ? goal.steps : [];
  const done = steps.filter((step) => step.done).length;
  return {
    ...goal,
    steps,
    progress: Math.round(progress * 10000) / 10000,
    isCompleted: progress >= 1,
    currentValue: isChecklist ? done : goal.currentValue,
    targetValue: isChecklist ? steps.length : goal.targetValue,
  };
}

export function countDoneSteps(steps: GoalStep[] | null | undefined): number {
  return (steps ?? []).filter((step) => step.done).length;
}

export function reactionCounts(
  updateId: string,
  reactions: Array<{ updateId: string; employeeId: string; kind: ReactionKind }>,
): ReactionCounts {
  const counts: ReactionCounts = { clap: 0, fire: 0, muscle: 0, heart: 0 };
  for (const item of reactions) {
    if (item.updateId === updateId) counts[item.kind] += 1;
  }
  return counts;
}

function weekStartUtc(date: Date): number {
  const day = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const diff = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - diff);
  return day.getTime();
}

export function computeStreakWeeks(updates: GoalUpdate[]): number {
  const weeks = Array.from(
    new Set(updates.map((item) => weekStartUtc(new Date(item.createdAt)))),
  ).sort((a, b) => b - a);
  if (weeks.length === 0) return 0;
  const currentWeek = weekStartUtc(new Date());
  const first = weeks[0];
  if (first < currentWeek - 7 * 86_400_000) return 0;
  let streak = 0;
  let expected = first;
  for (const week of weeks) {
    if (week === expected) {
      streak += 1;
      expected -= 7 * 86_400_000;
    } else if (week < expected) {
      break;
    }
  }
  return streak;
}

export function computeBadges(params: {
  goalsTotal: number;
  goalsCompleted: number;
  updatesCount: number;
  maxProgress: number;
  streakWeeks: number;
  reactionsReceived: number;
  reactionsGiven: number;
}): BadgeId[] {
  const badges: BadgeId[] = [];
  if (params.goalsTotal >= 1) badges.push('first_goal');
  if (params.updatesCount >= 1) badges.push('first_step');
  if (params.maxProgress >= 0.5) badges.push('halfway');
  if (params.goalsCompleted >= 1) badges.push('finisher');
  if (params.goalsCompleted >= 3) badges.push('triple');
  if (params.streakWeeks >= 4) badges.push('streak_4');
  if (params.reactionsGiven >= 5) badges.push('supporter');
  if (params.reactionsReceived >= 10) badges.push('inspiration');
  return badges;
}

export interface RawReaction {
  updateId: string;
  employeeId: string;
  kind: ReactionKind;
}

export function computeEmployeeStats(
  employeeId: string,
  goals: Goal[],
  updates: GoalUpdate[],
  reactions: RawReaction[],
): EmployeeStats {
  const myGoals = goals.filter((goal) => goal.employeeId === employeeId);
  const visibleGoals = myGoals;
  const goalIds = new Set(visibleGoals.map((goal) => goal.id));
  const progresses = visibleGoals.map((goal) => goal.progress);
  const avgProgress =
    progresses.length > 0
      ? progresses.reduce((sum, value) => sum + value, 0) / progresses.length
      : 0;
  const maxProgress = progresses.length > 0 ? Math.max(...progresses) : 0;
  const goalsCompleted = progresses.filter((value) => value >= 1).length;

  const professional = visibleGoals.filter(
    (goal) => CATEGORY_MAP[goal.category].group === 'professional',
  );
  const personal = visibleGoals.filter(
    (goal) => CATEGORY_MAP[goal.category].group === 'personal',
  );
  const groupAvg = (items: Goal[]) =>
    items.length > 0
      ? items.reduce((sum, goal) => sum + goal.progress, 0) / items.length
      : 0;

  const myUpdates = updates.filter(
    (update) => update.employeeId === employeeId && goalIds.has(update.goalId),
  );
  const myUpdateIds = new Set(myUpdates.map((update) => update.id));

  const reactionsReceived = reactions.filter((reaction) =>
    myUpdateIds.has(reaction.updateId),
  ).length;
  const reactionsGiven = reactions.filter(
    (reaction) =>
      reaction.employeeId === employeeId && !myUpdateIds.has(reaction.updateId),
  ).length;
  const streakWeeks = computeStreakWeeks(myUpdates);

  const round4 = (value: number) => Math.round(value * 10000) / 10000;

  return {
    employeeId,
    goalsTotal: visibleGoals.length,
    goalsCompleted,
    avgProgress: round4(avgProgress),
    progressProfessional: round4(groupAvg(professional)),
    progressPersonal: round4(groupAvg(personal)),
    updatesCount: myUpdates.length,
    reactionsReceived,
    reactionsGiven,
    streakWeeks,
    badges: computeBadges({
      goalsTotal: visibleGoals.length,
      goalsCompleted,
      updatesCount: myUpdates.length,
      maxProgress,
      streakWeeks,
      reactionsReceived,
      reactionsGiven,
    }),
  };
}

export function runnerFromEmployee(
  employee: PublicEmployee & { sortOrder?: number },
  stats: EmployeeStats,
): Runner {
  return {
    ...employee,
    sortOrder: employee.sortOrder ?? 0,
    goalsTotal: stats.goalsTotal,
    goalsCompleted: stats.goalsCompleted,
    avgProgress: stats.avgProgress,
    progressProfessional: stats.progressProfessional,
    progressPersonal: stats.progressPersonal,
    updatesCount: stats.updatesCount,
    reactionsReceived: stats.reactionsReceived,
    reactionsGiven: stats.reactionsGiven,
    streakWeeks: stats.streakWeeks,
    badges: stats.badges,
  };
}

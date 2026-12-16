export type CategoryId =
  | 'career'
  | 'learning'
  | 'health'
  | 'finance'
  | 'hobby'
  | 'personal';

export type CategoryGroup = 'professional' | 'personal';

export type GoalKind = 'numeric' | 'checklist';

export type MoodId = 'fire' | 'rocket' | 'smile' | 'muscle' | 'star';

export type ReactionKind = 'clap' | 'fire' | 'muscle' | 'heart';

export type BadgeId =
  | 'first_goal'
  | 'first_step'
  | 'halfway'
  | 'finisher'
  | 'triple'
  | 'streak_4'
  | 'supporter'
  | 'inspiration';

export type EventPhase = 'active' | 'finale';

export type ApiMode = 'demo' | 'supabase';

export type FeedFilter =
  | 'all'
  | 'finishes'
  | 'professional'
  | 'personal'
  | CategoryId;

export interface PublicEmployee {
  id: string;
  fullName: string;
  position: string;
  about: string;
  photoUrl: string | null;
}

export interface GoalStep {
  id: string;
  text: string;
  done: boolean;
}

export interface Goal {
  id: string;
  employeeId: string;
  title: string;
  description: string;
  category: CategoryId;
  kind: GoalKind;
  targetValue: number;
  currentValue: number;
  unit: string;
  steps: GoalStep[];
  dueDate: string | null;
  progress: number;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GoalDraft {
  title: string;
  description: string;
  category: CategoryId;
  kind: GoalKind;
  targetValue: number;
  currentValue: number;
  unit: string;
  steps: GoalStep[];
  dueDate: string | null;
}

export interface ReportProgressInput {
  currentValue?: number | null;
  steps?: GoalStep[] | null;
  note: string;
  mood: MoodId;
}

export interface ReactionCounts {
  clap: number;
  fire: number;
  muscle: number;
  heart: number;
}

export interface GoalUpdate {
  id: string;
  goalId: string;
  goalTitle: string;
  goalDescription: string;
  goalKind: GoalKind;
  goalUnit: string;
  category: CategoryId;
  employeeId: string;
  employeeName: string;
  employeePosition: string;
  employeePhotoUrl: string | null;
  progress: number;
  note: string;
  mood: MoodId;
  reactions: ReactionCounts;
  myReactions: ReactionKind[];
  createdAt: string;
}

export interface EmployeeStats {
  employeeId: string;
  goalsTotal: number;
  goalsCompleted: number;
  avgProgress: number;
  progressProfessional: number;
  progressPersonal: number;
  updatesCount: number;
  reactionsReceived: number;
  reactionsGiven: number;
  streakWeeks: number;
  badges: BadgeId[];
}

export interface Runner extends PublicEmployee {
  sortOrder: number;
  goalsTotal: number;
  goalsCompleted: number;
  avgProgress: number;
  progressProfessional: number;
  progressPersonal: number;
  updatesCount: number;
  reactionsReceived: number;
  reactionsGiven: number;
  streakWeeks: number;
  badges: BadgeId[];
}

export interface Settings {
  eventTitle: string;
  eventTagline: string;
  seasonYear: number;
  finaleAt: string;
  maxGoalsPerUser: number;
  teamGoal: number;
  finaleMode: boolean;
}

export interface TeamStats {
  totalGoals: number;
  completedGoals: number;
  totalUpdates: number;
  totalReactions: number;
  totalEmployees: number;
  teamGoal: number;
}

export interface PublicBootstrap {
  settings: Settings;
  employees: PublicEmployee[];
  runners: Runner[];
  recentUpdates: GoalUpdate[];
  totalGoals: number;
  completedGoals: number;
  totalUpdates: number;
  totalReactions: number;
  totalEmployees: number;
  phase: EventPhase;
  serverNow: string;
}

export interface AppState {
  me: PublicEmployee;
  settings: Settings;
  phase: EventPhase;
  myGoals: Goal[];
  runners: Runner[];
  myStats: EmployeeStats;
  team: TeamStats;
  recentUpdates: GoalUpdate[];
  serverNow: string;
}

export interface FeedParams {
  limit?: number;
  offset?: number;
  filter?: FeedFilter | null;
}

export interface FeedResult {
  items: GoalUpdate[];
  total: number;
  hasMore: boolean;
}

export interface ProfileData {
  employee: PublicEmployee;
  stats: EmployeeStats;
  goals: Goal[];
  updates: GoalUpdate[];
}

export interface ReportProgressResult {
  goal: Goal;
  update: GoalUpdate;
  progressBefore: number;
  progressAfter: number;
  completedNow: boolean;
}

export interface ReactionToggleResult {
  updateId: string;
  kind: ReactionKind;
  active: boolean;
  update: GoalUpdate;
}

export interface UpdateProfileInput {
  position: string;
  about: string;
}

export interface AdminEmployee extends PublicEmployee {
  isActive: boolean;
  sortOrder: number;
  goalsTotal: number;
  goalsCompleted: number;
  avgProgress: number;
  updatesCount: number;
  reactionsReceived: number;
}

export interface AdminGoal extends Goal {
  employeeName: string;
  isHidden: boolean;
  updatesCount: number;
}

export interface AdminUpdate extends GoalUpdate {
  isHidden: boolean;
}

export interface AdminData {
  employees: AdminEmployee[];
  goals: AdminGoal[];
  updates: AdminUpdate[];
  settings: Settings;
}

export interface AdminSession {
  email: string;
}

export interface EmployeeInput {
  fullName: string;
  position: string;
  about: string;
  isActive: boolean;
  sortOrder: number;
  photoUrl: string | null;
}

export interface BulkEmployeeInput {
  fullName: string;
  position: string;
  about: string;
}

export interface AdminApi {
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  getSession(): Promise<AdminSession | null>;
  checkAccess(): Promise<boolean>;
  getData(): Promise<AdminData>;
  createEmployee(input: EmployeeInput): Promise<AdminEmployee>;
  updateEmployee(id: string, input: EmployeeInput): Promise<AdminEmployee>;
  deleteEmployee(id: string): Promise<void>;
  uploadPhoto(employeeId: string, file: File): Promise<string>;
  bulkCreateEmployees(inputs: BulkEmployeeInput[]): Promise<number>;
  setGoalHidden(id: string, hidden: boolean): Promise<void>;
  deleteGoal(id: string): Promise<void>;
  setUpdateHidden(id: string, hidden: boolean): Promise<void>;
  deleteUpdate(id: string): Promise<void>;
  updateSettings(settings: Settings): Promise<Settings>;
  resetDemo(): Promise<void>;
}

export interface AppApi {
  mode: ApiMode;
  getPublicBootstrap(): Promise<PublicBootstrap>;
  getState(employeeId: string): Promise<AppState>;
  getFeed(viewerId: string | null, params?: FeedParams): Promise<FeedResult>;
  getProfile(employeeId: string, viewerId: string | null): Promise<ProfileData>;
  createGoal(employeeId: string, input: GoalDraft): Promise<Goal>;
  updateGoalDetails(
    employeeId: string,
    goalId: string,
    input: GoalDraft,
  ): Promise<Goal>;
  reportProgress(
    employeeId: string,
    goalId: string,
    input: ReportProgressInput,
  ): Promise<ReportProgressResult>;
  deleteGoal(employeeId: string, goalId: string): Promise<void>;
  toggleReaction(
    employeeId: string,
    updateId: string,
    kind: ReactionKind,
  ): Promise<ReactionToggleResult>;
  updateMyProfile(
    employeeId: string,
    input: UpdateProfileInput,
  ): Promise<PublicEmployee>;
  admin: AdminApi;
}

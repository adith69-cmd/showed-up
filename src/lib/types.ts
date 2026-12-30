export type WorkoutTier = 'full' | 'minimum' | 'tiny';
export type CheckInTier = WorkoutTier | 'rest';

export type Exercise = {
  name: string;
  reps?: string;
  durationSec?: number;
};

export type SessionTemplate = {
  id: string;
  name: string;
  tier: WorkoutTier;
  durationMin: number;
  exercises: Exercise[];
};

export type Profile = {
  id: string;
  name: string;
  avatar: string;
  identityStatement: string;
  /** Local 24h time, "HH:MM". */
  showUpTime: string;
  minimumSession: SessionTemplate;
  roastMode: boolean;
  /**
   * Local calendar day ("YYYY-MM-DD") the journey began (onboarding day).
   * Days before this are never counted as misses or grace candidates.
   */
  startedOn?: string;
  /**
   * ISO timestamp until which crew nudge copy auto-switches to Hype mode
   * (triggered for 48h after returning from a 3+ day break).
   */
  hypeUntil?: string;
};

export type SimulatedCheckIn = {
  id: string;
  memberId: string;
  /** Local calendar day, "YYYY-MM-DD". */
  date: string;
  tier: CheckInTier;
  /** Local 24h morning time, e.g. "06:42". */
  time: string;
};

export type NudgeMode = 'supportive' | 'roast' | 'hype';

export type CrewNudge = {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  date: string;
  message: string;
  mode: NudgeMode;
  sentAt: string;
};

export type NotificationKind = 'show_up' | 'nudge_30m' | 'comeback' | 'crew_goal';

export type NotificationLogEntry = {
  id: string;
  kind: NotificationKind;
  /** Local calendar day, "YYYY-MM-DD". */
  date: string;
  title: string;
  body: string;
  sentAt: string;
};

/* ---------- Stage 7: Train tab, exercise library & session builder ---------- */

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'legs'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'cardio'
  | 'full body'
  | 'mobility';

export type EquipmentType =
  | 'none'
  | 'dumbbell'
  | 'barbell'
  | 'machine'
  | 'cable'
  | 'kettlebell'
  | 'bodyweight';

export type LibraryExercise = {
  id: string;
  name: string;
  muscle: MuscleGroup;
  equipment: EquipmentType;
  defaultSets: number;
  defaultReps: string;
  isCustom?: boolean;
};

export type PlannedSet = {
  reps: string;
  done: boolean;
};

export type PlannedItem = {
  exerciseId: string;
  sets: PlannedSet[];
};

export type TodaySession = {
  id: string;
  name: string;
  tier: WorkoutTier;
  items: PlannedItem[];
  /** 'sets' uses the Hevy-style checklist; 'timer' uses the simple fast-lane timer. */
  mode?: 'sets' | 'timer';
  /** Fixed duration in minutes for timer-mode templates (e.g. 10-min walk). */
  durationMin?: number;
};

export type SavedTemplate = {
  id: string;
  name: string;
  tier: WorkoutTier;
  mode?: 'sets' | 'timer';
  durationMin?: number;
  items: { exerciseId: string; sets: number; reps: string }[];
  isCustom?: boolean;
};

export type CrewMember = {
  id: string;
  name: string;
  avatar: string;
  isSelf: boolean;
  simulated?: boolean;
};

export type Crew = {
  id: string;
  name: string;
  code: string;
  weeklyGoal: number;
  members: CrewMember[];
  graceTokensTotal: number;
  graceTokensUsed: number;
};

export type CheckIn = {
  id: string;
  /** Local calendar day, "YYYY-MM-DD". */
  date: string;
  tier: CheckInTier;
  durationMin: number;
  notes?: string;
  photoName?: string;
  /** Optional Stage 1 extension: which moves from the plan were marked done. */
  exercisesDone?: string[];
};

export type Post = {
  id: string;
  authorId: string;
  createdAt: number;
  sessionTitle: string;
  tier: WorkoutTier;
  durationMin: number;
  exercises: { name: string; sets: number; reps: string }[];
  note?: string;
  photoDataUrl?: string;
  likes: string[];
  visibility: 'crew' | 'private';
};

export type StreakState = {
  current: number;
  longest: number;
  /** Crew grace tokens spent during the current (Monday-based) week. */
  graceTokensThisWeek: number;
};

/**
 * A crew grace token spent to cover one missed day for one crew member.
 * `weekKey` is the Monday of the week the token was spent — the weekly
 * budget resets when `weekKeyOf(today)` moves on.
 */
export type GraceUse = {
  id: string;
  memberId: string;
  /** The missed calendar day that is now grace-protected. */
  date: string;
  weekKey: string;
  usedAt: string;
};

export const WORKOUT_TIERS: WorkoutTier[] = ['full', 'minimum', 'tiny'];

export const TIER_LABEL: Record<CheckInTier, string> = {
  full: 'Full',
  minimum: 'Minimum',
  tiny: 'Tiny',
  rest: 'Rest',
};

export function isWorkoutTier(value: string | undefined | null): value is WorkoutTier {
  return value === 'full' || value === 'minimum' || value === 'tiny';
}

import type {
  EquipmentType,
  LibraryExercise,
  MuscleGroup,
  PlannedItem,
  SavedTemplate,
  TodaySession,
  WorkoutTier,
} from '../lib/types';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'chest',
  'back',
  'legs',
  'shoulders',
  'arms',
  'core',
  'cardio',
  'full body',
  'mobility',
];

export const EQUIPMENT_TYPES: EquipmentType[] = [
  'none',
  'bodyweight',
  'dumbbell',
  'barbell',
  'kettlebell',
  'cable',
  'machine',
];

/**
 * 50 seeded exercises with plain, beginner-friendly names.
 * Covers bodyweight, dumbbell, barbell, kettlebell, cable, machine, cardio & mobility.
 */
export const SEED_EXERCISES: LibraryExercise[] = [
  // Bodyweight basics (12)
  { id: 'ex-pushup', name: 'Push-up', muscle: 'chest', equipment: 'bodyweight', defaultSets: 3, defaultReps: '8-12' },
  { id: 'ex-incline-pushup', name: 'Incline push-up', muscle: 'chest', equipment: 'bodyweight', defaultSets: 3, defaultReps: '8-12' },
  { id: 'ex-squat', name: 'Bodyweight squat', muscle: 'legs', equipment: 'bodyweight', defaultSets: 3, defaultReps: '10-15' },
  { id: 'ex-lunge', name: 'Reverse lunge', muscle: 'legs', equipment: 'bodyweight', defaultSets: 3, defaultReps: '8/leg' },
  { id: 'ex-glute-bridge', name: 'Glute bridge', muscle: 'legs', equipment: 'bodyweight', defaultSets: 3, defaultReps: '12' },
  { id: 'ex-wall-sit', name: 'Wall sit', muscle: 'legs', equipment: 'bodyweight', defaultSets: 2, defaultReps: '30s' },
  { id: 'ex-plank', name: 'Plank', muscle: 'core', equipment: 'bodyweight', defaultSets: 3, defaultReps: '30s' },
  { id: 'ex-dead-bug', name: 'Dead bug', muscle: 'core', equipment: 'bodyweight', defaultSets: 2, defaultReps: '8/side' },
  { id: 'ex-crunch', name: 'Crunch', muscle: 'core', equipment: 'bodyweight', defaultSets: 3, defaultReps: '12-15' },
  { id: 'ex-superman', name: 'Superman hold', muscle: 'back', equipment: 'bodyweight', defaultSets: 2, defaultReps: '20s' },
  { id: 'ex-mountain-climber', name: 'Mountain climber', muscle: 'full body', equipment: 'bodyweight', defaultSets: 3, defaultReps: '30s' },
  { id: 'ex-burpee', name: 'Burpee', muscle: 'full body', equipment: 'bodyweight', defaultSets: 3, defaultReps: '6-8' },

  // Additional bodyweight/full body (3)
  { id: 'ex-jumping-jack', name: 'Jumping jack', muscle: 'cardio', equipment: 'bodyweight', defaultSets: 3, defaultReps: '30s' },
  { id: 'ex-calf-raise', name: 'Standing calf raise', muscle: 'legs', equipment: 'bodyweight', defaultSets: 3, defaultReps: '15' },
  { id: 'ex-pullup', name: 'Assisted pull-up', muscle: 'back', equipment: 'bodyweight', defaultSets: 3, defaultReps: '6-8' },

  // Dumbbell basics (11)
  { id: 'ex-db-bench', name: 'Dumbbell bench press', muscle: 'chest', equipment: 'dumbbell', defaultSets: 3, defaultReps: '8-12' },
  { id: 'ex-db-incline', name: 'Incline dumbbell press', muscle: 'chest', equipment: 'dumbbell', defaultSets: 3, defaultReps: '8-12' },
  { id: 'ex-db-row', name: 'Dumbbell row', muscle: 'back', equipment: 'dumbbell', defaultSets: 3, defaultReps: '10/side' },
  { id: 'ex-db-ohp', name: 'Dumbbell shoulder press', muscle: 'shoulders', equipment: 'dumbbell', defaultSets: 3, defaultReps: '8-10' },
  { id: 'ex-db-lateral', name: 'Lateral raise', muscle: 'shoulders', equipment: 'dumbbell', defaultSets: 3, defaultReps: '12-15' },
  { id: 'ex-db-curl', name: 'Dumbbell bicep curl', muscle: 'arms', equipment: 'dumbbell', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-db-hammer', name: 'Hammer curl', muscle: 'arms', equipment: 'dumbbell', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-db-tricep', name: 'Overhead tricep extension', muscle: 'arms', equipment: 'dumbbell', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-db-goblet', name: 'Goblet squat', muscle: 'legs', equipment: 'dumbbell', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-db-rdl', name: 'Dumbbell Romanian deadlift', muscle: 'legs', equipment: 'dumbbell', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-db-lunge', name: 'Dumbbell lunge', muscle: 'legs', equipment: 'dumbbell', defaultSets: 3, defaultReps: '8/leg' },

  // Barbell basics (5)
  { id: 'ex-bb-bench', name: 'Barbell bench press', muscle: 'chest', equipment: 'barbell', defaultSets: 3, defaultReps: '6-10' },
  { id: 'ex-bb-squat', name: 'Barbell back squat', muscle: 'legs', equipment: 'barbell', defaultSets: 3, defaultReps: '6-8' },
  { id: 'ex-bb-deadlift', name: 'Barbell deadlift', muscle: 'back', equipment: 'barbell', defaultSets: 3, defaultReps: '5-8' },
  { id: 'ex-bb-row', name: 'Barbell row', muscle: 'back', equipment: 'barbell', defaultSets: 3, defaultReps: '8-10' },
  { id: 'ex-bb-ohp', name: 'Overhead press', muscle: 'shoulders', equipment: 'barbell', defaultSets: 3, defaultReps: '6-8' },

  // Machine & Cable (7)
  { id: 'ex-lat-pulldown', name: 'Lat pulldown', muscle: 'back', equipment: 'cable', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-cable-row', name: 'Seated cable row', muscle: 'back', equipment: 'cable', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-face-pull', name: 'Face pull', muscle: 'shoulders', equipment: 'cable', defaultSets: 3, defaultReps: '12-15' },
  { id: 'ex-tricep-pushdown', name: 'Tricep rope pushdown', muscle: 'arms', equipment: 'cable', defaultSets: 3, defaultReps: '12' },
  { id: 'ex-leg-press', name: 'Leg press', muscle: 'legs', equipment: 'machine', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-leg-curl', name: 'Seated leg curl', muscle: 'legs', equipment: 'machine', defaultSets: 3, defaultReps: '10-12' },
  { id: 'ex-chest-press', name: 'Machine chest press', muscle: 'chest', equipment: 'machine', defaultSets: 3, defaultReps: '10-12' },

  // Kettlebell (3)
  { id: 'ex-kb-swing', name: 'Kettlebell swing', muscle: 'full body', equipment: 'kettlebell', defaultSets: 3, defaultReps: '15' },
  { id: 'ex-kb-goblet', name: 'Kettlebell goblet squat', muscle: 'legs', equipment: 'kettlebell', defaultSets: 3, defaultReps: '10' },
  { id: 'ex-kb-carry', name: 'Farmer carry', muscle: 'full body', equipment: 'kettlebell', defaultSets: 3, defaultReps: '30s' },

  // Cardio (4)
  { id: 'ex-walk', name: 'Brisk walk', muscle: 'cardio', equipment: 'none', defaultSets: 1, defaultReps: '10 min' },
  { id: 'ex-run', name: 'Easy jog', muscle: 'cardio', equipment: 'none', defaultSets: 1, defaultReps: '10 min' },
  { id: 'ex-cycle', name: 'Stationary bike', muscle: 'cardio', equipment: 'machine', defaultSets: 1, defaultReps: '10 min' },
  { id: 'ex-jump-rope', name: 'Jump rope', muscle: 'cardio', equipment: 'none', defaultSets: 3, defaultReps: '45s' },

  // Mobility (5)
  { id: 'ex-hip-flexor', name: 'Hip flexor stretch', muscle: 'mobility', equipment: 'none', defaultSets: 2, defaultReps: '30s/side' },
  { id: 'ex-hamstring', name: 'Hamstring stretch', muscle: 'mobility', equipment: 'none', defaultSets: 2, defaultReps: '30s/side' },
  { id: 'ex-cat-cow', name: 'Cat-cow', muscle: 'mobility', equipment: 'none', defaultSets: 2, defaultReps: '45s' },
  { id: 'ex-shoulder-roll', name: 'Shoulder rolls', muscle: 'mobility', equipment: 'none', defaultSets: 2, defaultReps: '30s' },
  { id: 'ex-thoracic', name: 'Thoracic twist', muscle: 'mobility', equipment: 'none', defaultSets: 2, defaultReps: '30s/side' },
];

/** 8 prebuilt beginner-friendly session templates. */
export const PREBUILT_TEMPLATES: SavedTemplate[] = [
  {
    id: 'tpl-10m-walk',
    name: '10-min walk',
    tier: 'minimum',
    mode: 'timer',
    durationMin: 10,
    items: [
      { exerciseId: 'ex-walk', sets: 1, reps: '10 min' },
      { exerciseId: 'ex-shoulder-roll', sets: 1, reps: '30s' },
    ],
  },
  {
    id: 'tpl-10m-stretch',
    name: '10-min stretch',
    tier: 'minimum',
    mode: 'timer',
    durationMin: 10,
    items: [
      { exerciseId: 'ex-cat-cow', sets: 2, reps: '45s' },
      { exerciseId: 'ex-hip-flexor', sets: 2, reps: '30s/side' },
      { exerciseId: 'ex-hamstring', sets: 2, reps: '30s/side' },
      { exerciseId: 'ex-thoracic', sets: 2, reps: '30s/side' },
    ],
  },
  {
    id: 'tpl-5m-circuit',
    name: '5-min home circuit',
    tier: 'tiny',
    mode: 'sets',
    durationMin: 5,
    items: [
      { exerciseId: 'ex-squat', sets: 1, reps: '12' },
      { exerciseId: 'ex-incline-pushup', sets: 1, reps: '8' },
      { exerciseId: 'ex-plank', sets: 1, reps: '30s' },
      { exerciseId: 'ex-jumping-jack', sets: 1, reps: '30s' },
    ],
  },
  {
    id: 'tpl-push',
    name: 'Gym: push day',
    tier: 'full',
    mode: 'sets',
    items: [
      { exerciseId: 'ex-db-bench', sets: 3, reps: '8-12' },
      { exerciseId: 'ex-db-ohp', sets: 3, reps: '8-10' },
      { exerciseId: 'ex-db-incline', sets: 2, reps: '10-12' },
      { exerciseId: 'ex-db-lateral', sets: 3, reps: '12-15' },
      { exerciseId: 'ex-tricep-pushdown', sets: 3, reps: '12' },
    ],
  },
  {
    id: 'tpl-pull',
    name: 'Gym: pull day',
    tier: 'full',
    mode: 'sets',
    items: [
      { exerciseId: 'ex-lat-pulldown', sets: 3, reps: '10-12' },
      { exerciseId: 'ex-db-row', sets: 3, reps: '10/side' },
      { exerciseId: 'ex-cable-row', sets: 3, reps: '10-12' },
      { exerciseId: 'ex-face-pull', sets: 2, reps: '12-15' },
      { exerciseId: 'ex-db-curl', sets: 3, reps: '10-12' },
    ],
  },
  {
    id: 'tpl-legs',
    name: 'Gym: legs',
    tier: 'full',
    mode: 'sets',
    items: [
      { exerciseId: 'ex-db-goblet', sets: 3, reps: '10-12' },
      { exerciseId: 'ex-db-rdl', sets: 3, reps: '10-12' },
      { exerciseId: 'ex-leg-press', sets: 3, reps: '10-12' },
      { exerciseId: 'ex-leg-curl', sets: 3, reps: '10-12' },
      { exerciseId: 'ex-calf-raise', sets: 3, reps: '15' },
    ],
  },
  {
    id: 'tpl-full-body',
    name: 'Full body — 20 min',
    tier: 'full',
    mode: 'sets',
    items: [
      { exerciseId: 'ex-squat', sets: 3, reps: '12' },
      { exerciseId: 'ex-pushup', sets: 3, reps: '8-12' },
      { exerciseId: 'ex-db-row', sets: 3, reps: '10/side' },
      { exerciseId: 'ex-glute-bridge', sets: 2, reps: '12' },
      { exerciseId: 'ex-plank', sets: 2, reps: '30s' },
    ],
  },
  {
    id: 'tpl-mobility',
    name: 'Mobility reset',
    tier: 'tiny',
    mode: 'timer',
    durationMin: 6,
    items: [
      { exerciseId: 'ex-cat-cow', sets: 2, reps: '45s' },
      { exerciseId: 'ex-shoulder-roll', sets: 2, reps: '30s' },
      { exerciseId: 'ex-hip-flexor', sets: 2, reps: '30s/side' },
    ],
  },
];

/** Merge seeded library with user-created custom exercises (custom first). */
export function mergeExercises(custom: LibraryExercise[] = []): LibraryExercise[] {
  return [...custom, ...SEED_EXERCISES];
}

export function findExercise(
  exercises: LibraryExercise[],
  id: string,
): LibraryExercise | undefined {
  return exercises.find((ex) => ex.id === id);
}

/**
 * Estimate duration in minutes from planned items (sets × ~1.5 min, minimum 3 min).
 * Cardio "min" sets add their actual minute count.
 */
export function estimateDurationMin(
  items: { exerciseId: string; sets: { reps: string }[] }[],
  exercises: LibraryExercise[],
  fixedDuration?: number,
): number {
  if (typeof fixedDuration === 'number' && fixedDuration > 0) return fixedDuration;
  if (items.length === 0) return 0;

  let total = 0;
  for (const item of items) {
    const ex = findExercise(exercises, item.exerciseId);
    for (const set of item.sets) {
      const minMatch = set.reps.match(/(\d+)\s*min/i);
      if (minMatch) {
        total += Number(minMatch[1]);
      } else if (ex?.muscle === 'mobility') {
        total += 1;
      } else {
        total += 1.5;
      }
    }
  }
  return Math.max(3, Math.round(total));
}

/**
 * Auto-assign workout tier from estimated duration:
 *   <= 7 min  → 'tiny'
 *   <= 12 min → 'minimum'
 *   > 12 min  → 'full'
 */
export function tierFromDuration(durationMin: number): WorkoutTier {
  if (durationMin <= 7) return 'tiny';
  if (durationMin <= 12) return 'minimum';
  return 'full';
}

/**
 * Nudge a reps value up or down by one step for the builder stepper.
 * - "8-12"   → "9-13" / "7-11" (both ends move together)
 * - "12"     → "13" / "11"
 * - "10/side" → "11/side" / "9/side"
 * - "30s"    → "35s" / "25s" (time-style reps move in 5s steps)
 * - "10 min" → "11 min" / "9 min"
 * Non-numeric values are returned unchanged.
 */
export function stepReps(reps: string, delta: number): string {
  const trimmed = reps.trim();
  if (!trimmed || delta === 0) return trimmed;
  const range = trimmed.match(/^(\d+)(\s*-\s*)(\d+)(.*)$/);
  if (range) {
    const low = Math.max(1, Number(range[1]) + delta);
    const high = Math.max(low, Number(range[3]) + delta);
    return `${low}${range[2]}${high}${range[4]}`;
  }
  const single = trimmed.match(/^(\d+)(.*)$/);
  if (!single) return trimmed;
  const rest = single[2];
  const isSeconds = /^s(\/|\b)/i.test(rest) || /^sec/i.test(rest);
  const step = isSeconds ? delta * 5 : delta;
  const floor = isSeconds ? 5 : 1;
  const next = Math.max(floor, Number(single[1]) + step);
  return `${next}${rest}`;
}

/**
 * The tier Start should open today.
 * - Comeback pending always auto-shortens to Minimum (never miss twice).
 * - Otherwise a saved todaySession opens at its own auto-assigned tier.
 * - With no saved session, the pre-decided Full plan remains the default.
 */
export function resolveActiveTier(
  comebackPending: boolean,
  todaySession: Pick<TodaySession, 'tier'> | null | undefined,
): WorkoutTier {
  if (comebackPending) return 'minimum';
  return todaySession?.tier ?? 'full';
}

/** Convert a SavedTemplate into a fresh editable TodaySession. */
export function templateToTodaySession(
  template: SavedTemplate,
  exercises: LibraryExercise[],
): TodaySession {
  const items: PlannedItem[] = template.items.map((item) => ({
    exerciseId: item.exerciseId,
    sets: Array.from({ length: Math.max(1, item.sets) }, () => ({
      reps: item.reps,
      done: false,
    })),
  }));
  const est = estimateDurationMin(items, exercises, template.durationMin);
  return {
    id: template.id,
    name: template.name,
    tier: template.durationMin ? tierFromDuration(template.durationMin) : tierFromDuration(est),
    items,
    mode: template.mode ?? 'sets',
    ...(template.durationMin ? { durationMin: template.durationMin } : {}),
  };
}

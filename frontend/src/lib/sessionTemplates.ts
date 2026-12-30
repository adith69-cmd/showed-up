import type { Profile, SessionTemplate, WorkoutTier } from './types';

export type SessionPlan = {
  id: string;
  /** Short plan name shown in onboarding and summaries. */
  name: string;
  tagline: string;
  full: SessionTemplate;
  minimum: SessionTemplate;
  tiny: SessionTemplate;
};

/**
 * Pre-seeded session library: 3 plans × 3 tiers = 9 templates.
 * The plan a user picks as their bare-minimum move in onboarding decides
 * today's pre-decided Full / Minimum / Tiny sessions. No browsing needed.
 */
export const SESSION_PLANS: SessionPlan[] = [
  {
    id: 'starter',
    name: 'Starter circuit',
    tagline: 'No gear. Just you and gravity.',
    full: {
      id: 'starter-full',
      name: 'Starter circuit',
      tier: 'full',
      durationMin: 20,
      exercises: [
        { name: 'Bodyweight squats', reps: '12 reps' },
        { name: 'Incline push-ups', reps: '8 reps' },
        { name: 'Glute bridges', reps: '10 reps' },
        { name: 'Dead bugs', reps: '8 each side' },
        { name: 'March in place', durationSec: 60 },
        { name: 'Standing forward fold', durationSec: 30 },
      ],
    },
    minimum: {
      id: 'starter-minimum',
      name: 'Starter circuit — Minimum',
      tier: 'minimum',
      durationMin: 10,
      exercises: [
        { name: 'Bodyweight squats', reps: '10 reps' },
        { name: 'Incline push-ups', reps: '6 reps' },
        { name: 'Glute bridges', reps: '8 reps' },
        { name: 'Dead bugs', reps: '6 each side' },
      ],
    },
    tiny: {
      id: 'starter-tiny',
      name: 'Starter circuit — Tiny',
      tier: 'tiny',
      durationMin: 5,
      exercises: [
        { name: 'Bodyweight squats', reps: '8 reps' },
        { name: 'Wall push-ups', reps: '6 reps' },
        { name: 'March in place', durationSec: 45 },
      ],
    },
  },
  {
    id: 'walk',
    name: 'Walk + mobility',
    tagline: 'Fresh air and looser hips.',
    full: {
      id: 'walk-full',
      name: 'Walk + mobility',
      tier: 'full',
      durationMin: 20,
      exercises: [
        { name: 'Brisk walk', durationSec: 720 },
        { name: 'Calf raises', reps: '12 reps' },
        { name: 'Bodyweight good mornings', reps: '10 reps' },
        { name: 'Hip flexor stretch', reps: '30 sec each side' },
        { name: 'Easy walk to cool down', durationSec: 180 },
      ],
    },
    minimum: {
      id: 'walk-minimum',
      name: 'Walk + mobility — Minimum',
      tier: 'minimum',
      durationMin: 10,
      exercises: [
        { name: 'Brisk walk', durationSec: 420 },
        { name: 'Calf raises', reps: '10 reps' },
        { name: 'Hip flexor stretch', reps: '30 sec each side' },
      ],
    },
    tiny: {
      id: 'walk-tiny',
      name: 'Walk + mobility — Tiny',
      tier: 'tiny',
      durationMin: 5,
      exercises: [
        { name: 'Walk around the block', durationSec: 240 },
        { name: 'Shoulder rolls', durationSec: 30 },
      ],
    },
  },
  {
    id: 'reset',
    name: 'Stretch reset',
    tagline: 'Unclench. Reset. Go again.',
    full: {
      id: 'reset-full',
      name: 'Stretch reset',
      tier: 'full',
      durationMin: 20,
      exercises: [
        { name: 'Cat-cow', reps: '8 reps' },
        { name: "World's greatest stretch", reps: '5 each side' },
        { name: 'Glute bridge hold', reps: '30 sec' },
        { name: 'Figure-4 stretch', reps: '30 sec each side' },
        { name: 'Child’s pose', durationSec: 60 },
        { name: 'Easy walk', durationSec: 300 },
      ],
    },
    minimum: {
      id: 'reset-minimum',
      name: 'Stretch reset — Minimum',
      tier: 'minimum',
      durationMin: 10,
      exercises: [
        { name: 'Cat-cow', reps: '6 reps' },
        { name: "World's greatest stretch", reps: '3 each side' },
        { name: 'Figure-4 stretch', reps: '30 sec each side' },
        { name: 'Child’s pose', durationSec: 45 },
      ],
    },
    tiny: {
      id: 'reset-tiny',
      name: 'Stretch reset — Tiny',
      tier: 'tiny',
      durationMin: 5,
      exercises: [
        { name: 'Cat-cow', reps: '5 reps' },
        { name: 'Child’s pose', durationSec: 45 },
        { name: 'Slow breathing', durationSec: 60 },
      ],
    },
  },
];

export function templateFor(plan: SessionPlan, tier: WorkoutTier): SessionTemplate {
  return plan[tier];
}

const ALL_TEMPLATES: SessionTemplate[] = SESSION_PLANS.flatMap((plan) => [
  plan.full,
  plan.minimum,
  plan.tiny,
]);

export const SESSION_TEMPLATES: SessionTemplate[] = ALL_TEMPLATES;

export function findTemplate(id: string): SessionTemplate | undefined {
  return ALL_TEMPLATES.find((template) => template.id === id);
}

export function planForTemplateId(templateId: string | undefined): SessionPlan {
  const match = SESSION_PLANS.find(
    (plan) =>
      plan.minimum.id === templateId ||
      plan.full.id === templateId ||
      plan.tiny.id === templateId,
  );
  return match ?? SESSION_PLANS[0];
}

export function planForProfile(profile: Pick<Profile, 'minimumSession'>): SessionPlan {
  return planForTemplateId(profile.minimumSession?.id);
}

export function getTodaySessions(profile: Pick<Profile, 'minimumSession'>): {
  plan: SessionPlan;
  byTier: Record<WorkoutTier, SessionTemplate>;
} {
  const plan = planForProfile(profile);
  return {
    plan,
    byTier: { full: plan.full, minimum: plan.minimum, tiny: plan.tiny },
  };
}

export function exerciseDetail(exercise: { reps?: string; durationSec?: number }): string {
  if (exercise.reps) return exercise.reps;
  if (typeof exercise.durationSec === 'number') {
    if (exercise.durationSec >= 60) {
      const mins = exercise.durationSec / 60;
      return `${Number.isInteger(mins) ? mins : mins.toFixed(1)} min`;
    }
    return `${exercise.durationSec} sec`;
  }
  return '';
}

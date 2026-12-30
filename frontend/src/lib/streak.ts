import { addDaysKey } from './date';
import type { CheckIn, StreakState } from './types';

/**
 * One entry per calendar day. If legacy/imported data has both a rest and a
 * workout on the same day, the workout wins.
 */
export function checkInsByDate(checkIns: CheckIn[]): Map<string, CheckIn> {
  const byDate = new Map<string, CheckIn>();
  for (const checkIn of checkIns) {
    const existing = byDate.get(checkIn.date);
    if (!existing || (existing.tier === 'rest' && checkIn.tier !== 'rest')) {
      byDate.set(checkIn.date, checkIn);
    }
  }
  return byDate;
}

export function getCheckInForDate(checkIns: CheckIn[], date: string): CheckIn | undefined {
  return checkInsByDate(checkIns).get(date);
}

/** Evidence = workout check-ins. Rest days are valid, but they don't inflate the count. */
export function countEvidence(checkIns: CheckIn[]): number {
  let total = 0;
  for (const checkIn of checkInsByDate(checkIns).values()) {
    if (checkIn.tier !== 'rest') total += 1;
  }
  return total;
}

export type StreakOptions = {
  /** Dates covered by a crew grace token for the self member. */
  graceDates?: Iterable<string>;
  /** Grace tokens the crew has spent during the current week. */
  graceTokensThisWeek?: number;
};

/**
 * Streak rules (Stage 1 + Stage 2):
 * - Full / Minimum / Tiny each add +1. Tiny counts the same as Full.
 * - Rest preserves the streak without adding a day (the streak "naps, not dies").
 * - Grace bridges a grace-covered missed day the same way: the run continues,
 *   but the covered day adds no checkmark (evidence stays honest).
 * - Today is always still open until it ends; any uncovered past miss breaks
 *   the current streak.
 * `longest` is computed across the whole history, with rest and grace bridges.
 */
export function computeStreak(
  checkIns: CheckIn[],
  today: string,
  options: StreakOptions = {},
): StreakState {
  const byDate = checkInsByDate(checkIns);
  const graceDates = new Set<string>();
  for (const date of options.graceDates ?? []) {
    // Today can never be grace-covered; ignore defensively.
    if (date !== today) graceDates.add(date);
  }

  let current = 0;
  let cursor = today;
  if (!byDate.has(today)) cursor = addDaysKey(today, -1);

  // Bounded walk: real data vectors are small, this just prevents runaway loops.
  for (let i = 0; i < 36600; i += 1) {
    const entry = byDate.get(cursor);
    if (entry) {
      if (entry.tier !== 'rest') current += 1;
    } else if (!graceDates.has(cursor)) {
      break;
    }
    cursor = addDaysKey(cursor, -1);
  }

  const sortedDates = [...new Set([...byDate.keys(), ...graceDates])].sort();
  let longest = 0;
  let running = 0;
  let previous: string | null = null;
  for (const date of sortedDates) {
    if (previous !== null && addDaysKey(previous, 1) !== date) {
      running = 0;
    }
    const entry = byDate.get(date);
    if (entry) {
      if (entry.tier !== 'rest') running += 1;
    }
    // Grace-only dates bridge a miss without adding a checkmark.
    if (running > longest) longest = running;
    previous = date;
  }

  return {
    current,
    longest: Math.max(longest, current),
    graceTokensThisWeek: options.graceTokensThisWeek ?? 0,
  };
}

export const EMPTY_STREAK: StreakState = {
  current: 0,
  longest: 0,
  graceTokensThisWeek: 0,
};

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural;
}

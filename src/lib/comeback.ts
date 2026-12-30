import { addDaysKey } from './date';
import { checkInsByDate } from './streak';
import type { CheckIn, GraceUse } from './types';

export type ComebackStatus = {
  /** Consecutive days immediately before today with no check-in and no grace. */
  consecutiveMisses: number;
  yesterdayMissed: boolean;
  /** Yesterday slipped and today is still open: show "Never miss twice" + shorten today's pick. */
  comebackPending: boolean;
  /** Yesterday slipped and today has a workout check-in: the comeback is secured. */
  comebackSecured: boolean;
};

/**
 * The local day the journey began. Fresh profiles store `startedOn`; older
 * saves fall back to the earliest check-in on record (or today).
 */
export function resolveStartedOn(
  startedOn: string | undefined,
  checkIns: CheckIn[],
  today: string,
): string {
  if (startedOn) return startedOn;
  let earliest: string | null = null;
  for (const checkIn of checkIns) {
    if (earliest === null || checkIn.date < earliest) earliest = checkIn.date;
  }
  return earliest && earliest < today ? earliest : today;
}

export function getComebackStatus(args: {
  checkIns: CheckIn[];
  graceUses: GraceUse[];
  selfMemberId: string | undefined;
  startedOn?: string;
  today: string;
}): ComebackStatus {
  const { checkIns, graceUses, selfMemberId, today } = args;
  const byDate = checkInsByDate(checkIns);
  const startedOn = resolveStartedOn(args.startedOn, checkIns, today);
  const covered = new Set<string>();
  for (const use of graceUses) {
    if (use.memberId === selfMemberId) covered.add(use.date);
  }

  let consecutiveMisses = 0;
  let cursor = addDaysKey(today, -1);
  for (let i = 0; i < 3660; i += 1) {
    if (cursor < startedOn) break;
    if (byDate.has(cursor) || covered.has(cursor)) break;
    consecutiveMisses += 1;
    cursor = addDaysKey(cursor, -1);
  }

  const todayEntry = byDate.get(today);
  const workoutToday = !!todayEntry && todayEntry.tier !== 'rest';
  const restToday = todayEntry?.tier === 'rest';
  const yesterdayMissed = consecutiveMisses >= 1;

  return {
    consecutiveMisses,
    yesterdayMissed,
    comebackPending: yesterdayMissed && !workoutToday && !restToday,
    comebackSecured: yesterdayMissed && workoutToday,
  };
}

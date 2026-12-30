import { addDaysKey, fromDateKey } from './date';
import { checkInsByDate } from './streak';
import type { CheckIn, Crew, CrewMember, GraceUse, SimulatedCheckIn } from './types';

export type GraceSpendError =
  | 'no-tokens'
  | 'not-eligible'
  | 'already-covered'
  | 'already-checked-in';

/** Monday-based week key: the local date key of that week's Monday. */
export function weekKeyOf(dateKey: string): string {
  const weekday = fromDateKey(dateKey).getDay(); // 0 = Sunday ... 6 = Saturday
  const daysSinceMonday = (weekday + 6) % 7;
  return addDaysKey(dateKey, -daysSinceMonday);
}

/**
 * Days that can still be covered with a grace token today, newest first:
 * - every day of the current Monday-based week up to yesterday, plus
 * - yesterday itself even when it belongs to last week, so a Monday can still
 *   cover a Sunday slip using the fresh week's tokens.
 * Days before the journey began (`startedOn`) are never candidates.
 */
export function graceCandidateDates(today: string, startedOn?: string): string[] {
  const yesterday = addDaysKey(today, -1);
  const monday = weekKeyOf(today);
  let start = monday < yesterday ? monday : yesterday;
  if (startedOn && startedOn > start) start = startedOn;

  const dates: string[] = [];
  if (start > yesterday) return dates;
  let cursor = yesterday;
  while (cursor >= start && dates.length < 8) {
    dates.push(cursor);
    cursor = addDaysKey(cursor, -1);
  }
  return dates;
}

export function graceUsesInWeek(graceUses: GraceUse[], today: string): GraceUse[] {
  const weekKey = weekKeyOf(today);
  return graceUses.filter((use) => use.weekKey === weekKey);
}

export function graceUsedCount(graceUses: GraceUse[], today: string): number {
  return graceUsesInWeek(graceUses, today).length;
}

export function graceRemaining(
  crew: Pick<Crew, 'graceTokensTotal'>,
  graceUses: GraceUse[],
  today: string,
): number {
  return Math.max(0, crew.graceTokensTotal - graceUsedCount(graceUses, today));
}

/** Dates protected by grace for one member (across all weeks). */
export function graceDatesFor(graceUses: GraceUse[], memberId: string | undefined): Set<string> {
  const dates = new Set<string>();
  if (!memberId) return dates;
  for (const use of graceUses) {
    if (use.memberId === memberId) dates.add(use.date);
  }
  return dates;
}

export function graceUsesForMember(
  graceUses: GraceUse[],
  memberId: string | undefined,
): GraceUse[] {
  if (!memberId) return [];
  return graceUses.filter((use) => use.memberId === memberId);
}

/**
 * Missed days for a crew member that could still be covered, newest first.
 * Self checks real `checkIns`; simulated members check `simulatedCheckIns`.
 */
export function memberMissedDates(args: {
  memberId: string | undefined;
  isSelf: boolean;
  today: string;
  checkIns: CheckIn[];
  graceUses: GraceUse[];
  startedOn?: string;
  simulatedCheckIns?: SimulatedCheckIn[];
}): string[] {
  const { memberId, isSelf, today, checkIns, graceUses, startedOn, simulatedCheckIns = [] } = args;
  const covered = graceDatesFor(graceUses, memberId);
  const byDate = isSelf ? checkInsByDate(checkIns) : null;
  const simDates = !isSelf && memberId
    ? new Set(simulatedCheckIns.filter((e) => e.memberId === memberId).map((e) => e.date))
    : null;
  return graceCandidateDates(today, startedOn).filter(
    (date) =>
      !covered.has(date) &&
      !(byDate && byDate.has(date)) &&
      !(simDates && simDates.has(date)),
  );
}

/** Validation shared by the store (and testable on its own). */
export function checkGraceSpend(args: {
  crew: Pick<Crew, 'graceTokensTotal'>;
  member: CrewMember;
  date: string;
  today: string;
  checkIns: CheckIn[];
  graceUses: GraceUse[];
  startedOn?: string;
  simulatedCheckIns?: SimulatedCheckIn[];
}): GraceSpendError | null {
  const { crew, member, date, today, checkIns, graceUses, startedOn, simulatedCheckIns = [] } = args;
  if (graceRemaining(crew, graceUses, today) <= 0) return 'no-tokens';
  if (!graceCandidateDates(today, startedOn).includes(date)) return 'not-eligible';
  if (graceUses.some((use) => use.memberId === member.id && use.date === date)) {
    return 'already-covered';
  }
  if (member.isSelf && checkInsByDate(checkIns).has(date)) return 'already-checked-in';
  if (
    !member.isSelf &&
    simulatedCheckIns.some((entry) => entry.memberId === member.id && entry.date === date)
  ) {
    return 'already-checked-in';
  }
  return null;
}

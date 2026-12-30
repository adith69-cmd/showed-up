import { addDaysKey, fromDateKey, weekdayNarrow } from './date';
import { graceDatesFor } from './grace';
import { checkInsByDate, pluralize } from './streak';
import { TIER_LABEL, type CheckIn, type CheckInTier, type GraceUse } from './types';

export type RecapDayState = 'check' | 'rest' | 'grace' | 'hollow';

export type RecapDay = {
  date: string;
  /** Sunday-first single letter, e.g. "M". */
  weekday: string;
  /** Day of month, e.g. "29". */
  dayNum: string;
  isToday: boolean;
  state: RecapDayState;
  tier?: CheckInTier;
  /** Accessible description of the day. */
  label: string;
};

/** Rolling 7 days ending today, oldest first. */
export function buildRecapWeek(args: {
  checkIns: CheckIn[];
  graceUses: GraceUse[];
  selfMemberId: string | undefined;
  today: string;
}): RecapDay[] {
  const { checkIns, graceUses, selfMemberId, today } = args;
  const byDate = checkInsByDate(checkIns);
  const covered = graceDatesFor(graceUses, selfMemberId);
  const days: RecapDay[] = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const date = addDaysKey(today, offset);
    const entry = byDate.get(date);
    let state: RecapDayState = 'hollow';
    if (entry && entry.tier !== 'rest') state = 'check';
    else if (entry?.tier === 'rest') state = 'rest';
    else if (covered.has(date)) state = 'grace';

    const dayDate = fromDateKey(date);
    const weekday = weekdayNarrow(date);
    const dayNum = String(dayDate.getDate());
    const longName = dayDate.toLocaleDateString('en-US', { weekday: 'long' });
    const dateLabel = dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    let label: string;
    if (state === 'check' && entry) {
      label = `${longName}, ${dateLabel}: checked in with a ${TIER_LABEL[entry.tier]} session`;
    } else if (state === 'rest') {
      label = `${longName}, ${dateLabel}: rest day, streak protected`;
    } else if (state === 'grace') {
      label = `${longName}, ${dateLabel}: grace token used, streak saved`;
    } else if (offset === 0) {
      label = `Today, ${dateLabel}: open slot, not checked in yet`;
    } else {
      label = `${longName}, ${dateLabel}: no check-in`;
    }
    days.push({ date, weekday, dayNum, isToday: offset === 0, state, tier: entry?.tier, label });
  }
  return days;
}

export function countRecapChecks(days: RecapDay[]): number {
  return days.filter((day) => day.state === 'check').length;
}

export function recapHeadline(count: number): string {
  if (count <= 0) return '0 times. The week is still open.';
  return `${count} ${pluralize(count, 'time')}. ${count} ${pluralize(count, 'receipt')}.`;
}

/** Short two-line headline used on the preview card and the exported image. */
export function recapCardLines(count: number): [string, string] {
  if (count <= 0) return ['0 times.', "Week's open."];
  return [`${count} ${pluralize(count, 'time')}.`, `${count} ${pluralize(count, 'receipt')}.`];
}

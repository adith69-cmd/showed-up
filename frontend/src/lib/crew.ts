import type {
  CheckIn,
  CheckInTier,
  Crew,
  CrewMember,
  Profile,
  SimulatedCheckIn,
} from './types';
import { addDaysKey, makeCrewCode, makeId } from './date';
import { weekKeyOf } from './grace';
import { checkInsByDate } from './streak';

export const DEFAULT_PROFILE_NAME = 'Ace';
export const DEFAULT_CREW_NAME = 'Day Ones';
export const DEFAULT_WEEKLY_GOAL = 16;
export const WEEKLY_GOAL_PRESETS = [12, 16, 20] as const;

/** Demo squadmates. Clearly labeled `simulated: true` (demo data, no backend). */
export const DEMO_SQUAD_MEMBERS: CrewMember[] = [
  { id: 'sim-maya', name: 'Maya', avatar: '🌿', isSelf: false, simulated: true },
  { id: 'sim-jordan', name: 'Jordan', avatar: '⚡', isSelf: false, simulated: true },
  { id: 'sim-sam', name: 'Sam', avatar: '🌙', isSelf: false, simulated: true },
];

export function buildCrew(
  crewName: string,
  profile: Pick<Profile, 'id' | 'name' | 'avatar'>,
  options: { code?: string; weeklyGoal?: number } = {},
): Crew {
  const goal =
    typeof options.weeklyGoal === 'number' && options.weeklyGoal >= 1
      ? Math.round(options.weeklyGoal)
      : DEFAULT_WEEKLY_GOAL;
  const code = options.code?.trim().toUpperCase() || makeCrewCode();
  return {
    id: makeId('crew'),
    name: crewName.trim().slice(0, 28) || DEFAULT_CREW_NAME,
    code,
    weeklyGoal: goal,
    members: [
      { id: profile.id, name: profile.name, avatar: profile.avatar, isSelf: true },
      ...DEMO_SQUAD_MEMBERS.map((member) => ({ ...member })),
    ],
    graceTokensTotal: 2,
    graceTokensUsed: 0,
  };
}

export function selfMember(crew: Crew | null | undefined): CrewMember | undefined {
  return crew?.members.find((member) => member.isSelf);
}

/** Simple deterministic hash (0..2^32-1) for repeatable demo check-ins. */
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function formatHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

const SIM_WORKOUT_TIERS: CheckInTier[] = ['full', 'minimum', 'tiny'];

/**
 * Deterministically decide one simulated member's entry for one calendar day.
 * Spec 10: ~60% workout check-in chance/day, random morning time, random tier,
 * occasional rest day (~8%). Returns null when the member hasn't checked in.
 */
export function rollSimulatedEntry(
  crewId: string,
  memberId: string,
  date: string,
): SimulatedCheckIn | null {
  const h = hashSeed(`${crewId}:${memberId}:${date}`);
  const roll = (h % 100) / 100;

  if (roll < 0.6) {
    const tier = SIM_WORKOUT_TIERS[(h >>> 8) % SIM_WORKOUT_TIERS.length];
    // Morning window: 05:45 – 09:44
    const minutes = 5 * 60 + 45 + ((h >>> 12) % 240);
    return {
      id: `sim_${memberId}_${date}`,
      memberId,
      date,
      tier,
      time: formatHHMM(minutes),
    };
  }
  if (roll < 0.68) {
    const minutes = 7 * 60 + ((h >>> 12) % 180);
    return {
      id: `sim_${memberId}_${date}`,
      memberId,
      date,
      tier: 'rest',
      time: formatHHMM(minutes),
    };
  }
  return null;
}

/**
 * Ensure deterministic simulated entries exist for all simulated members across
 * the rolling 7-day window ending `today`. Existing entries are kept untouched,
 * so manual "Simulate next check-in" boosts persist across refreshes.
 */
export function generateSimulatedWindow(
  crew: Crew,
  today: string,
  existing: SimulatedCheckIn[],
): SimulatedCheckIn[] {
  const seen = new Set(existing.map((entry) => `${entry.memberId}:${entry.date}`));
  const simMembers = crew.members.filter((member) => member.simulated);
  const additions: SimulatedCheckIn[] = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const date = addDaysKey(today, offset);
    for (const member of simMembers) {
      const key = `${member.id}:${date}`;
      if (seen.has(key)) continue;
      const entry = rollSimulatedEntry(crew.id, member.id, date);
      if (entry) {
        additions.push(entry);
        seen.add(key);
      }
    }
  }

  return additions.length > 0 ? [...existing, ...additions] : existing;
}

/** Lookup one simulated member's entry on a given date. */
export function getSimulatedEntry(
  simulatedCheckIns: SimulatedCheckIn[],
  memberId: string,
  date: string,
): SimulatedCheckIn | undefined {
  return simulatedCheckIns.find((entry) => entry.memberId === memberId && entry.date === date);
}

/**
 * Pick the next lagging simulated member today and generate a morning workout
 * entry for them (useful for the demo "Simulate check-in" action).
 */
export function simulateNextTodayCheckIn(
  crew: Crew,
  today: string,
  existing: SimulatedCheckIn[],
  now: Date = new Date(),
): SimulatedCheckIn | null {
  const candidate = crew.members.find(
    (member) => member.simulated && !getSimulatedEntry(existing, member.id, today),
  );
  if (!candidate) return null;
  const h = hashSeed(`${crew.id}:${candidate.id}:${today}:manual:${existing.length}`);
  const tier = SIM_WORKOUT_TIERS[h % SIM_WORKOUT_TIERS.length];
  const minutes = now.getHours() * 60 + now.getMinutes();
  return {
    id: `sim_${candidate.id}_${today}`,
    memberId: candidate.id,
    date: today,
    tier,
    time: formatHHMM(minutes),
  };
}

/** Count workout check-ins (Full/Minimum/Tiny; rest excluded) for the crew in a date range. */
export function countCrewWorkoutsInDates(args: {
  crew: Crew | null;
  checkIns: CheckIn[];
  simulatedCheckIns: SimulatedCheckIn[];
  dates: Set<string>;
}): number {
  const { crew, checkIns, simulatedCheckIns, dates } = args;
  if (!crew) return 0;

  let total = 0;
  const selfByDate = checkInsByDate(checkIns);
  for (const date of dates) {
    const entry = selfByDate.get(date);
    if (entry && entry.tier !== 'rest') total += 1;
  }

  const simMemberIds = new Set(crew.members.filter((m) => m.simulated).map((m) => m.id));
  const simSeen = new Set<string>();
  for (const entry of simulatedCheckIns) {
    if (!simMemberIds.has(entry.memberId)) continue;
    if (!dates.has(entry.date) || entry.tier === 'rest') continue;
    const key = `${entry.memberId}:${entry.date}`;
    if (simSeen.has(key)) continue;
    simSeen.add(key);
    total += 1;
  }

  return total;
}

/** Monday-based week date set (Mon..today) for the shared weekly goal bar. */
export function currentWeekDates(today: string): Set<string> {
  const dates = new Set<string>();
  const monday = weekKeyOf(today);
  let cursor = monday;
  for (let i = 0; i < 7; i += 1) {
    dates.add(cursor);
    if (cursor >= today) break;
    cursor = addDaysKey(cursor, 1);
  }
  return dates;
}

/** Rolling 7-day date set (ending today) for Recap crew totals. */
export function rollingSevenDates(today: string): Set<string> {
  const dates = new Set<string>();
  for (let offset = -6; offset <= 0; offset += 1) {
    dates.add(addDaysKey(today, offset));
  }
  return dates;
}

/** How many crew members have logged a workout (Full/Min/Tiny) today. */
export function countCheckedInToday(
  crew: Crew | null,
  checkIns: CheckIn[],
  simulatedCheckIns: SimulatedCheckIn[],
  today: string,
): number {
  if (!crew) return 0;
  let count = 0;
  const selfEntry = checkInsByDate(checkIns).get(today);
  if (selfEntry && selfEntry.tier !== 'rest') count += 1;

  for (const member of crew.members) {
    if (!member.simulated) continue;
    const sim = getSimulatedEntry(simulatedCheckIns, member.id, today);
    if (sim && sim.tier !== 'rest') count += 1;
  }
  return count;
}

/** Validate a user-typed crew invite code (loose forgiving format). */
export function normalizeCrewCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14);
}

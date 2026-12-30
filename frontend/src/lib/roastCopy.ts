import type { NudgeMode } from './types';
import { formatTime12h } from './date';

/** Duration (48 hours) that Hype copy stays active after returning from a 3+ day break. */
export const HYPE_WINDOW_MS = 48 * 60 * 60 * 1000;

/** Opt-in Roast Mode crew nudge lines (exact spec bank, crew-only, never public). */
export const ROAST_NUDGE_LINES: string[] = [
  'Wya chud? Your {time} slot is empty.',
  "Atp you're larping. Pull up.",
  'SMH. NPC behavior.',
  'Yapping excuses again?',
  'That excuse is mid.',
  'Skill issue. Pull up.',
  'Wasteman behavior.',
  'Aura -100 for ghosting.',
];

/** Default supportive crew nudge lines (when Roast Mode is off). */
export const SUPPORTIVE_NUDGE_LINES: string[] = [
  'Tiny counts today. 5 minutes keeps the streak alive.',
  'No pressure — pull up whenever you can. Crew has your back.',
  'Still time to lock in today’s receipt. We saved your spot.',
  'Just checking in. Even the tiny version is a win.',
];

/** Hype copy bank — auto-replaces Roast Mode for 48h after a 3+ day break. */
export const HYPE_NUDGE_LINES: string[] = [
  'Comeback energy is undefeated. Pull up when ready!',
  'Plot armor is fresh. One tiny rep keeps the wave going.',
  'We’re so back. Zero guilt, all momentum today.',
  'The crew is rooting for you. Grab today’s checkmark.',
];

/** True while the 48h post-break Hype override is active. */
export function isHypeModeActive(hypeUntil: string | undefined, nowMs = Date.now()): boolean {
  if (!hypeUntil) return false;
  const end = Date.parse(hypeUntil);
  return Number.isFinite(end) && end > nowMs;
}

/**
 * Effective copy mode for crew nudges and crew toasts.
 * Never gates or alters Pixel Bot's core mood/tone.
 */
export function effectiveNudgeMode(
  roastMode: boolean,
  hypeUntil: string | undefined,
  nowMs = Date.now(),
): NudgeMode {
  if (isHypeModeActive(hypeUntil, nowMs)) return 'hype';
  return roastMode ? 'roast' : 'supportive';
}

/** Returns the nudge copy bank for the active mode. */
export function nudgeBankFor(mode: NudgeMode): string[] {
  if (mode === 'hype') return HYPE_NUDGE_LINES;
  if (mode === 'roast') return ROAST_NUDGE_LINES;
  return SUPPORTIVE_NUDGE_LINES;
}

/**
 * Picks a crew nudge line in cycle order (no immediate back-to-back repeat).
 * Interpolates `{time}` with the short 12h slot time (e.g. "7:00").
 */
export function pickNudgeLine(args: {
  mode: NudgeMode;
  targetName: string;
  showUpTime: string;
  index: number;
}): { headline: string; body: string } {
  const bank = nudgeBankFor(args.mode);
  const shortTime = formatTime12h(args.showUpTime).replace(/\s?(AM|PM)$/i, '');
  const raw = bank[Math.abs(args.index) % bank.length];
  const body = raw.replace('{time}', shortTime);

  if (args.mode === 'roast') {
    return { headline: `Roasted ${args.targetName}.`, body };
  }
  if (args.mode === 'hype') {
    return { headline: `Hyped ${args.targetName}.`, body };
  }
  return { headline: `Nudged ${args.targetName}.`, body };
}

/** Friendly remaining-time string for the 48h Hype window (e.g. "47h left"). */
export function formatHypeRemaining(hypeUntil: string | undefined, nowMs = Date.now()): string {
  if (!hypeUntil) return '';
  const diff = Date.parse(hypeUntil) - nowMs;
  if (!Number.isFinite(diff) || diff <= 0) return '';
  const hours = Math.ceil(diff / (60 * 60 * 1000));
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const rem = hours % 24;
    return rem > 0 ? `${days}d ${rem}h left` : `${days}d left`;
  }
  return `${hours}h left`;
}

/** Live crew status copy from Section 9. */
export function crewStatusLine(args: {
  checkedInToday: number;
  totalMembers: number;
  weeklyDone: number;
  weeklyGoal: number;
}): string {
  const { checkedInToday, totalMembers, weeklyDone, weeklyGoal } = args;
  const remainingGoal = Math.max(0, weeklyGoal - weeklyDone);
  if (remainingGoal === 1) return 'Crew is 1 away. Be fr.';
  if (weeklyDone >= weeklyGoal && weeklyGoal > 0) return 'Crew hit the goal. Certified W.';
  if (checkedInToday === 0) return 'Crew is warming up. Who’s first?';
  if (checkedInToday >= totalMembers) return 'Crew is cooking. Everyone pulled up.';
  return `${checkedInToday} of ${totalMembers} pulled up. Who’s next?`;
}

/** Short label for the active nudge copy mode. */
export function nudgeModeLabel(mode: NudgeMode): string {
  if (mode === 'hype') return 'Hype (48h post-break)';
  if (mode === 'roast') return 'Roast Mode';
  return 'Supportive';
}

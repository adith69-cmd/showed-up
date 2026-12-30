/**
 * Pixel Bot mood engine + copy bank (Stage 3).
 * Moods are derived on every render from existing app state — never stored.
 */

export type BotMood =
  | 'waiting'
  | 'impatient'
  | 'happy'
  | 'hype'
  | 'comeback'
  | 'sus'
  | 'angry'
  | 'sad'
  | 'resting';

/** Canonical order used by the dev mood controls and the mood gallery. */
export const BOT_MOODS: BotMood[] = [
  'waiting',
  'impatient',
  'happy',
  'hype',
  'comeback',
  'sus',
  'angry',
  'sad',
  'resting',
];

/** Chip labels shown next to the bot for each mood. */
export const BOT_LABELS: Record<BotMood, string> = {
  waiting: 'JUST CHILLING',
  impatient: 'TAPPING FOOT',
  happy: 'FED',
  hype: 'LOCKED IN',
  comeback: "WE'RE SO BACK",
  sus: 'SIDE-EYE',
  angry: 'MALDING',
  sad: 'MELTING',
  resting: 'SLEEPING',
};

/** Rotating speech-bubble lines per mood. The bot only ever speaks its current mood's lines. */
export const BOT_LINES: Record<BotMood, string[]> = {
  waiting: [
    "Clock's ticking. 7:00. Be there.",
    "Ready to cook? I'm preheated.",
    "I'm just a pixel guy waiting. Don't ghost me.",
    'Wtm? Pull up at 7. Be fr.',
    'Ten minutes is a full W. No cap.',
    "You don't need to feel like it. You just need to start.",
    'Lowkey the hardest part is the shoes. Put them on.',
    'Nobody feels ready. They just start anyway.',
    "Don't wait for a good day. Make today count as one.",
  ],
  impatient: [
    'Wya? The slot is empty. Be fr.',
    "Atp I'm just pixels and disappointment.",
    "Clock it. You're late. Tiny counts tho.",
    "Don't make me mald. 10 mins. Go.",
    'Wya chud? The clock is doing its thing.',
    'SMH. The crew is cooking without you.',
    "Yapping again? The session doesn't need a speech.",
    'Ratio\'d by your own alarm clock.',
    'Unc, the workout is literally ten minutes.',
  ],
  happy: [
    'Checkmark secured. W.',
    "That's a receipt. No cap.",
    'Lowkey proud. Highkey goated.',
    'We cooked. Same time tomorrow?',
    'Tiny counts. Always has.',
    'Show up once today. That\'s the whole assignment.',
    'You showed up. That\'s the receipt.',
    "Lock in for ten minutes. You can quit after. (You won't.)",
  ],
  hype: [
    "W bot behavior. We're so back.",
    'Locked in. Certified cook.',
    'Aura farming complete. No cap.',
    'Goated streak. Keep cooking.',
    "You're him. Fr.",
    'One checkmark is proof. Proof beats plans.',
    'Motivation is mid. Systems are goated.',
    'Start ugly. Finishing is optional.',
    'You don\'t need a new plan. You need one rep.',
    'Small reps stack. Ask anyone who\'s been at it a year.',
  ],
  comeback: [
    "THE COMEBACK. WE'RE SO BACK.",
    'Plot armor restored. Certified W.',
    'Never miss twice. You did that.',
    "Crine. I'm proud. Again tomorrow?",
    'Consistency is just showing up on the boring days.',
  ],
  sus: [
    "Grace token gone. I'm watching you.",
    'One miss. Plot armor used. Sus.',
    'Not mad. Just disappointed. Lowkey mad.',
    "We don't miss twice. That's the rule, twin.",
    'That excuse is mid. Try again.',
    'NPC behavior. The main character would\'ve checked in.',
    'AFK from your goals? Bold.',
    'Vibe check failed. Retry.',
    'Glazing the excuse instead of glazing the W.',
    'Gatekeeping your own checkmark? Weird.',
    'The couch is not a personality.',
    'Sus. Very sus. We see you.',
  ],
  angry: [
    'CHUD ALERT. Wya?',
    "Atp you're larping as someone who trains.",
    "I'm malding. My pixels are mad.",
    'Skill issue. Fix it today. No yapping.',
    'Wasteman behavior detected. Check in now.',
    "Aura -100. I'm steaming. Literally.",
    'Skill issue. Fix it with one rep.',
    'Wasteman behavior detected.',
    'Melt move. The crew noticed.',
    'Aura -100 for ghosting.',
    "Don't crash out. Check in.",
    'Nerf the excuse. Buff the effort.',
    "Diff: discipline. You're losing.",
    'Mogged by your own calendar.',
    'Bare excuses. No reps.',
    "Chat, they're ghosting the crew again.",
    'Malding over ten minutes? Be fr.',
    'Tryhard at skipping. Wild.',
    "Don't let the streak take an L on your watch.",
  ],
  sad: [
    'Gutted. My little pixel heart.',
    "You're cooked? Nah. I'm just sad.",
    'I waited. You ghosted. Crine.',
    'Comeback arc when? I\'m on my knees.',
    'Lowkey melting. Please pull up.',
    "It's giving 'never again.' Prove me wrong.",
    "You're not behind. You're just not done yet.",
    'Bad day version still counts as showing up.',
    "You're allowed to do the minimum. You're not allowed to disappear.",
    'Five minutes beats zero. Every single time.',
    'Future you is watching. Give them something to work with.',
    "Brainrot won today. Tomorrow's yours.",
    'This is not the comeback story I ordered.',
    'Pixels are disappointed. Pixels are watching.',
  ],
  resting: [
    "Rest is canon. I'm sleeping too.",
    'Recovery arc. Pull up tomorrow.',
    'Zzz. The streak is napping. Not dead.',
  ],
};

/** Poke responses, cycled on every tap of the bot. */
export const POKE_LINES: string[] = [
  "Don't poke me. Poke your alarm.",
  "I'm pixels. You're potential. Lock in.",
  'Touch grass? No, touch Start.',
  'Boop received. Aura +1.',
  "Poke again and I'll tell the crew.",
];

/** How long each bubble line stays on screen before rotating. */
export const BUBBLE_ROTATE_MS = 6000;

export type DeriveBotMoodInput = {
  /** Today's entry, if any (a rest entry counts as today's check-in for mood 1). */
  todayCheckIn?: { tier: string } | null;
  /** Current local time. */
  now: Date;
  /** Profile show-up time, "HH:MM" (24h local). */
  showUpTime: string;
  /** Current streak after today's check-in (derived summary). */
  currentStreak: number;
  /** Consecutive missed days immediately before today (0 = yesterday covered/checked in). */
  consecutiveMisses: number;
};

/** True when the local wall clock is strictly before the profile's show-up time. */
export function isBeforeShowUpTime(now: Date, showUpTime: string): boolean {
  const [rawHour, rawMinute] = showUpTime.split(':').map(Number);
  const hour = Number.isFinite(rawHour) ? rawHour : 7;
  const minute = Number.isFinite(rawMinute) ? rawMinute : 0;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes < hour * 60 + minute;
}

/**
 * Exact Stage 3 mood priority (first match wins):
 *  1. today is rest                         → resting
 *  2. checked in today + yesterday missed   → comeback
 *  3. checked in today + streak >= 3        → hype
 *  4. checked in today                      → happy
 *  5. not in yet + before show-up time      → waiting
 *  6. not in yet + at/after show-up, 0 misses → impatient
 *  7. 1 consecutive miss                    → sus
 *  8. 2 consecutive misses                  → angry
 *  9. 3+ consecutive misses                 → sad
 */
export function deriveBotMood(input: DeriveBotMoodInput): BotMood {
  const { todayCheckIn, now, showUpTime, currentStreak, consecutiveMisses } = input;
  const misses = Math.max(0, Math.floor(consecutiveMisses));
  const streak = Math.max(0, Math.floor(currentStreak));

  if (todayCheckIn && todayCheckIn.tier === 'rest') return 'resting';
  const workoutToday = !!todayCheckIn && todayCheckIn.tier !== 'rest';

  if (workoutToday && misses >= 1) return 'comeback';
  if (workoutToday && streak >= 3) return 'hype';
  if (workoutToday) return 'happy';

  if (isBeforeShowUpTime(now, showUpTime)) return 'waiting';
  if (misses === 0) return 'impatient';
  if (misses === 1) return 'sus';
  if (misses === 2) return 'angry';
  return 'sad';
}

/** Next mood line in cycle order. Unknown/empty current lines start at the first line. */
export function nextBotLine(mood: BotMood, current: string | null): string {
  const lines = BOT_LINES[mood];
  if (lines.length === 0) return '';
  if (current === null) return lines[0];
  const index = lines.indexOf(current);
  if (index === -1) return lines[0];
  return lines[(index + 1) % lines.length];
}

/** Next poke line in cycle order (never immediate repeats). */
export function nextPokeLine(current: string | null): string {
  if (current === null) return POKE_LINES[0];
  const index = POKE_LINES.indexOf(current);
  if (index === -1) return POKE_LINES[0];
  return POKE_LINES[(index + 1) % POKE_LINES.length];
}

/** Human-readable mood name for dev controls / accessibility (e.g. "waiting"). */
export function moodName(mood: BotMood): string {
  return mood.charAt(0).toUpperCase() + mood.slice(1);
}

/**
 * Stage 6 default modes + identity statement mapping.
 * Onboarding uses flat, calm, deadpan labels; slang lives in the bot, crew, and feed.
 */

export type DefaultModeOption = {
  /** Short label chosen during onboarding (e.g. "Locked in"). */
  label: string;
  /** Mapped identity statement used on receipts/celebration. */
  identity: string;
  /** Emoji avatar paired with this mode. */
  emoji: string;
  /** Calm one-line description on onboarding Step 1. */
  blurb: string;
};

export const DEFAULT_MODES: DefaultModeOption[] = [
  {
    label: 'Locked in',
    identity: 'someone who trains daily',
    emoji: '🔒',
    blurb: 'Most days, same slot, keep it simple.',
  },
  {
    label: 'Low-key consistent',
    identity: 'someone who shows up most days',
    emoji: '🌿',
    blurb: 'Quiet rhythm. No big announcements.',
  },
  {
    label: 'Slow burn',
    identity: "someone who's in it for the long run",
    emoji: '🕯️',
    blurb: 'Building the habit one week at a time.',
  },
  {
    label: 'Just move',
    identity: 'someone who just moves',
    emoji: '👟',
    blurb: 'Five minutes counts. Keep the door open.',
  },
];

/** Map legacy Stage 0–5 labels cleanly so old localStorage saves keep rendering well. */
const LEGACY_TO_MODE: Record<string, string> = {
  "I'm that person": 'Locked in',
  'Certified shower-upper': 'Low-key consistent',
  'Lowkey locked in': 'Locked in',
};

/** Resolve any stored label (including legacy Stage 0–5 values) to its current mode label. */
export function normalizeDefaultLabel(raw: string | undefined | null): string {
  if (!raw) return DEFAULT_MODES[0].label;
  const trimmed = raw.trim();
  if (LEGACY_TO_MODE[trimmed]) return LEGACY_TO_MODE[trimmed];
  // Legacy onboarding label for the Slow burn mode (matched by prefix so the
  // retired phrasing never appears in the UI or source copy).
  if (/^main character\b/i.test(trimmed)) return 'Slow burn';
  const exact = DEFAULT_MODES.find(
    (mode) => mode.label.toLowerCase() === trimmed.toLowerCase(),
  );
  if (exact) return exact.label;
  // Unknown or very old Stage 0 phrasing falls back to the calm first option.
  return DEFAULT_MODES[0].label;
}

/** Return the mapped identity statement (e.g. "someone who trains daily"). */
export function identityForDefault(raw: string | undefined | null): string {
  const normalized = normalizeDefaultLabel(raw);
  const match = DEFAULT_MODES.find(
    (mode) => mode.label.toLowerCase() === normalized.toLowerCase(),
  );
  return match?.identity ?? 'someone who shows up';
}

/**
 * Home / Profile header line: mirrors the chosen option exactly, e.g.
 * "Default: Locked in", "Default: Low-key consistent", "Default: Slow burn".
 */
export function formatDefaultHeader(raw: string | undefined | null): string {
  const label = normalizeDefaultLabel(raw);
  return `Default: ${label}`;
}

/**
 * Format 24h "HH:MM" rounded up to the next 5-minute increment.
 * Falls back to "07:00" if `now` is unavailable/invalid.
 */
export function roundToNext5Min(now: Date = new Date()): string {
  if (!now || Number.isNaN(now.getTime())) return '07:00';
  // Any leftover seconds push the ceiling into the next minute, so 07:00:01 → 07:05.
  const partialMinute = now.getSeconds() > 0 || now.getMilliseconds() > 0 ? 1 : 0;
  const totalMinutes = now.getHours() * 60 + now.getMinutes() + partialMinute;
  const rounded = (Math.ceil(totalMinutes / 5) * 5) % (24 * 60);
  const hh = String(Math.floor(rounded / 60)).padStart(2, '0');
  const mm = String(rounded % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

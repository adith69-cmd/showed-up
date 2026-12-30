import type { BotMood } from './botMoods';

/**
 * Pixel Bot art (Stage 3).
 * Every mood is a 16×16 grid rendered as one <rect> per painted cell.
 * Palette is locked to the app tokens:
 *   .  transparent
 *   B  #151F16  body fill
 *   b  #0E1410  body edge / feet
 *   L  #B7FF00  lime (eyes, mouth, antennae, sparkles, z's)
 *   W  #F4F7F2  cream (eye glints, teeth, tear)
 *   S  #A4AEA5  muted (brows, steam, tear tail)
 */
export const BOT_PALETTE = {
  B: '#151F16',
  b: '#0E1410',
  L: '#B7FF00',
  W: '#F4F7F2',
  S: '#A4AEA5',
} as const;

export type PixelChar = keyof typeof BOT_PALETTE;
export const BOT_GRID_SIZE = 16;

/** [x (col), y (row)] in 16×16 grid units, origin top-left. */
export type Cell = [number, number];

export type MoodArt = {
  /** 16 strings of 16 palette chars. */
  rows: string[];
  /** Eye cells hidden for a beat during the blink animation. */
  blink?: Cell[];
  /** Eye cells moved by the slow side-eye glance animation. */
  glance?: Cell[];
  /** Foot cells lifted by the impatient foot-tap animation. */
  footTap?: Cell[];
  /** Centers [x, y] of 4-cell diamond sparkles. */
  sparkles?: Cell[];
  /** Centers [x, y] of plus-shaped steam puffs. */
  steam?: Cell[];
  /** [x, y, char] tear drop cells (cream bead + muted tail). */
  tear?: [number, number, 'W' | 'S'][];
  /** Floating "z z z" overlay. */
  zzz?: boolean;
  /** CSS confetti overlay. */
  confetti?: boolean;
};

/** Top row of the standard 2×2 lime eyes (cols 4–5 and 10–11, row 6). */
const EYE_TOP: Cell[] = [
  [4, 6],
  [5, 6],
  [10, 6],
  [11, 6],
];

const ANTENNA = '.....L....L.....';
const TOP = '..bbbbbbbbbbbb..';
const ROW_FILL = '..bBBBBBBBBBBb..';
const BOTTOM = '..bbbbbbbbbbbb..';
const FEET = '...bb......bb...';
const EMPTY = '................';

// waiting — calm open eyes, small flat smile (idle bob 2s)
const WAITING_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  ROW_FILL,
  ROW_FILL,
  '..bBLLBBBBLLBb..',
  '..bBLLBBBBLLBb..',
  ROW_FILL,
  ROW_FILL,
  '..bBBBBLLBBBBb..',
  ROW_FILL,
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

// impatient — muted angled-down brows, flat unimpressed mouth, tapping foot
const IMPATIENT_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  '..bSSSBBBBSSSb..',
  '..bBBSBBBBSBBb..',
  '..bBLLBBBBLLBb..',
  '..bBLLBBBBLLBb..',
  ROW_FILL,
  ROW_FILL,
  '..bBBBLLLLBBBb..',
  ROW_FILL,
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

// happy — the base bot: 2×2 lime eyes + classic smile
const HAPPY_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  ROW_FILL,
  ROW_FILL,
  '..bBLLBBBBLLBb..',
  '..bBLLBBBBLLBb..',
  ROW_FILL,
  '..bBBBLBBLBBBb..',
  '..bBBBLLLLBBBb..',
  ROW_FILL,
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

// hype — bright glinted eyes, big open toothy grin, sparkles, bouncing
const HYPE_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  ROW_FILL,
  ROW_FILL,
  '..bBWLBBBBWLBb..',
  '..bBLLBBBBLLBb..',
  ROW_FILL,
  '..bBBLBBBBLBBb..',
  '..bBBLLWWLLBBb..',
  '..bBBBLLLLBBBb..',
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

// comeback — glinted eyes + huge open grin, sparkles + confetti
const COMEBACK_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  ROW_FILL,
  ROW_FILL,
  '..bBWLBBBBWLBb..',
  '..bBLLBBBBLLBb..',
  ROW_FILL,
  '..bBLBBBBBBLBb..',
  '..bBLLLLLLLLBb..',
  '..bBBLLLLLLBBb..',
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

// sus — one 1px squint eye, the other wide and glancing sideways, crooked flat mouth
const SUS_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  ROW_FILL,
  ROW_FILL,
  '..bBBBBBBLLBBb..',
  '..bBLLBBBLLBBb..',
  ROW_FILL,
  ROW_FILL,
  '..bBBBBLLLBBBb..',
  ROW_FILL,
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

// angry — thick slanted lime slash eyes, frown, steam puffs, jitter
const ANGRY_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  ROW_FILL,
  '..bLLBBBBBBLLb..',
  '..bLLLBBBBLLLb..',
  '..bBLLLBBLLLBb..',
  '..bBBLLBBLLBBb..',
  '..bBBBBLLBBBBb..',
  '..bBBBLBBLBBBb..',
  ROW_FILL,
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

// sad — droopy eyes, frown, a tear sliding down, slow droop
const SAD_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  ROW_FILL,
  ROW_FILL,
  '..bBBLBBBBLBBb..',
  '..bBLLBBBBLLBb..',
  ROW_FILL,
  '..bBBBBLLBBBBb..',
  '..bBBBLBBLBBBb..',
  ROW_FILL,
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

// resting — closed 1px eye lines, small flat mouth, z z z, slow breathing
const RESTING_ROWS = [
  EMPTY,
  ANTENNA,
  ANTENNA,
  TOP,
  ROW_FILL,
  ROW_FILL,
  ROW_FILL,
  '..bBLLBBBBLLBb..',
  ROW_FILL,
  ROW_FILL,
  '..bBBBBLLBBBBb..',
  ROW_FILL,
  BOTTOM,
  FEET,
  EMPTY,
  EMPTY,
];

export const BOT_ART: Record<BotMood, MoodArt> = {
  waiting: {
    rows: WAITING_ROWS,
    blink: EYE_TOP,
  },
  impatient: {
    rows: IMPATIENT_ROWS,
    blink: EYE_TOP,
    footTap: [
      [11, 13],
      [12, 13],
    ],
  },
  happy: {
    rows: HAPPY_ROWS,
    blink: EYE_TOP,
  },
  hype: {
    rows: HYPE_ROWS,
    blink: EYE_TOP,
    sparkles: [
      [13, 1],
      [1, 14],
      [14, 14],
    ],
  },
  comeback: {
    rows: COMEBACK_ROWS,
    blink: EYE_TOP,
    sparkles: [
      [13, 1],
      [1, 1],
      [1, 14],
      [14, 14],
    ],
    confetti: true,
  },
  sus: {
    rows: SUS_ROWS,
    glance: [
      [9, 6],
      [10, 6],
      [9, 7],
      [10, 7],
    ],
  },
  angry: {
    rows: ANGRY_ROWS,
    steam: [
      [1, 1],
      [14, 1],
    ],
  },
  sad: {
    rows: SAD_ROWS,
    tear: [
      [4, 8, 'W'],
      [4, 9, 'S'],
    ],
  },
  resting: {
    rows: RESTING_ROWS,
    zzz: true,
  },
};

/** 4-cell diamond sparkle around a center cell. */
export function sparkleCells(cx: number, cy: number): Cell[] {
  return [
    [cx, cy - 1],
    [cx - 1, cy],
    [cx + 1, cy],
    [cx, cy + 1],
  ];
}

/** 5-cell plus-shaped steam puff around a center cell. */
export function steamCells(cx: number, cy: number): Cell[] {
  return [
    [cx, cy],
    [cx - 1, cy],
    [cx + 1, cy],
    [cx, cy - 1],
    [cx, cy + 1],
  ];
}

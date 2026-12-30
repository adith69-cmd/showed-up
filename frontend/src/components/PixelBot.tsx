import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import {
  BOT_ART,
  BOT_GRID_SIZE,
  BOT_PALETTE,
  sparkleCells,
  steamCells,
  type Cell,
  type MoodArt,
  type PixelChar,
} from '../lib/botArt';
import type { BotMood } from '../lib/botMoods';

export type PixelBotSize = 'sm' | 'md' | 'lg';

/** Locked sizes: sm 48 (sidebar + recap), md 96 (home), lg 160 (comeback callout). */
export const PIXEL_BOT_SIZES: Record<PixelBotSize, number> = {
  sm: 48,
  md: 96,
  lg: 160,
};

type PixelBotProps = {
  mood: BotMood;
  size?: PixelBotSize;
  /** Bump this number to replay the squish (poke) animation. */
  pokeSignal?: number;
  /** Force all CSS animations to pause (e.g. static renders). Offscreen bots auto-pause. */
  paused?: boolean;
  /** True when the bot is purely decorative (e.g. inside a button that already has a label). */
  decorative?: boolean;
  className?: string;
};

type CssVars = CSSProperties & Record<`--${string}`, string | number>;

const cellKey = ([x, y]: Cell) => `${x},${y}`;

function fillAt(rows: string[], [x, y]: Cell): string | null {
  const ch = rows[y]?.[x];
  if (!ch || ch === '.') return null;
  return BOT_PALETTE[ch as PixelChar] ?? null;
}

/** Static CSS confetti burst for the comeback mood (positions in % of the bot box). */
const CONFETTI = [
  { x: 46, y: 38, dx: -0.42, dy: -0.34, rot: -160, color: BOT_PALETTE.L, d: 0 },
  { x: 52, y: 36, dx: 0.38, dy: -0.4, rot: 140, color: BOT_PALETTE.W, d: 0.12 },
  { x: 48, y: 40, dx: -0.52, dy: 0.12, rot: 210, color: BOT_PALETTE.S, d: 0.24 },
  { x: 54, y: 40, dx: 0.52, dy: 0.16, rot: -190, color: BOT_PALETTE.L, d: 0.06 },
  { x: 44, y: 44, dx: -0.3, dy: 0.46, rot: 120, color: BOT_PALETTE.W, d: 0.3 },
  { x: 56, y: 44, dx: 0.32, dy: 0.48, rot: -130, color: BOT_PALETTE.L, d: 0.18 },
  { x: 50, y: 34, dx: 0.04, dy: -0.5, rot: 260, color: BOT_PALETTE.L, d: 0.36 },
  { x: 42, y: 36, dx: -0.2, dy: -0.46, rot: 100, color: BOT_PALETTE.W, d: 0.42 },
  { x: 58, y: 36, dx: 0.22, dy: -0.44, rot: -110, color: BOT_PALETTE.S, d: 0.48 },
  { x: 50, y: 46, dx: 0.1, dy: 0.52, rot: 180, color: BOT_PALETTE.W, d: 0.54 },
] as const;

/** Cells that live in their own animated <g> layer instead of the static body. */
function animatedCellKeys(art: MoodArt): Set<string> {
  const keys = new Set<string>();
  for (const cell of art.blink ?? []) keys.add(cellKey(cell));
  for (const cell of art.glance ?? []) keys.add(cellKey(cell));
  for (const cell of art.footTap ?? []) keys.add(cellKey(cell));
  return keys;
}

/**
 * Pixel Bot — a 16×16 pixel-art creature rendered as inline SVG (<rect> per
 * painted cell, crisp edges, zero image assets). Mood picks the art, overlays
 * and CSS-only animations; the palette is locked to the app design tokens.
 */
export function PixelBot({
  mood,
  size = 'md',
  pokeSignal = 0,
  paused = false,
  decorative = false,
  className = '',
}: PixelBotProps) {
  const px = PIXEL_BOT_SIZES[size];
  const art = BOT_ART[mood];
  const rootRef = useRef<HTMLSpanElement>(null);
  const [offscreen, setOffscreen] = useState(false);
  const [squishOn, setSquishOn] = useState(false);
  const [lastPokeSignal, setLastPokeSignal] = useState(pokeSignal);

  // A new pokeSignal replays the one-shot squish; onAnimationEnd clears it.
  if (pokeSignal !== lastPokeSignal) {
    setLastPokeSignal(pokeSignal);
    setSquishOn(pokeSignal > 0);
  }

  // Pausable animations: offscreen bots (and hidden/collapsed UI) stop animating.
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setOffscreen(!entry.isIntersecting);
      },
      { threshold: 0.01 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const isPaused = paused || offscreen;
  const skip = animatedCellKeys(art);

  const bodyRects: ReactElement[] = [];
  for (let y = 0; y < art.rows.length; y += 1) {
    const row = art.rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const ch = row[x];
      if (ch === '.') continue;
      const fill = BOT_PALETTE[ch as PixelChar];
      if (!fill) continue;
      if (skip.has(`${x},${y}`)) continue;
      bodyRects.push(<rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={fill} />);
    }
  }

  const blinkRects = (art.blink ?? []).map(([x, y]) => {
    const fill = fillAt(art.rows, [x, y]) ?? BOT_PALETTE.L;
    return <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
  });
  const footRects = (art.footTap ?? []).map(([x, y]) => {
    const fill = fillAt(art.rows, [x, y]) ?? BOT_PALETTE.b;
    return <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
  });
  const glanceRects = (art.glance ?? []).map(([x, y]) => {
    const fill = fillAt(art.rows, [x, y]) ?? BOT_PALETTE.L;
    return <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
  });

  const a11yProps = decorative
    ? ({ 'aria-hidden': true } as const)
    : ({ role: 'img', 'aria-label': `Pixel Bot, mood: ${mood}` } as const);

  return (
    <span
      ref={rootRef}
      className={[
        'pixel-bot',
        `pixel-bot--${mood}`,
        `pixel-bot--${size}`,
        isPaused ? 'pixel-bot--paused' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ width: px, height: px, '--bot-size': `${px}px` } as CssVars}
      data-pixel-bot={mood}
      data-bot-size={size}
      data-paused={isPaused ? 'true' : 'false'}
      {...a11yProps}
    >
      {art.confetti && <span aria-hidden="true" className="pixel-bot-burst" />}

      <span
        key={pokeSignal}
        className={`pixel-bot-squish${squishOn ? ' pixel-bot-squish--on' : ''}`}
        onAnimationEnd={(event) => {
          if (event.animationName === 'bot-squish') setSquishOn(false);
        }}
      >
        <svg
          className="pixel-bot-art"
          viewBox={`0 0 ${BOT_GRID_SIZE} ${BOT_GRID_SIZE}`}
          width={px}
          height={px}
          shapeRendering="crispEdges"
          aria-hidden="true"
          focusable="false"
        >
          <g className="pixel-bot-body">{bodyRects}</g>
          {blinkRects.length > 0 && <g className="pixel-bot-blink">{blinkRects}</g>}
          {footRects.length > 0 && <g className="pixel-bot-foot">{footRects}</g>}
          {glanceRects.length > 0 && <g className="pixel-bot-glance">{glanceRects}</g>}

          {(art.sparkles ?? []).map(([cx, cy], index) => (
            <g
              key={`sparkle-${cx}-${cy}`}
              className="pixel-bot-sparkle"
              style={{ '--d': `${index * 0.22}s` } as CssVars}
            >
              {sparkleCells(cx, cy).map(([x, y]) => (
                <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={BOT_PALETTE.L} />
              ))}
            </g>
          ))}

          {(art.steam ?? []).map(([cx, cy], index) => (
            <g
              key={`steam-${cx}-${cy}`}
              className="pixel-bot-steam"
              style={{ '--d': `${index * 0.35}s` } as CssVars}
            >
              {steamCells(cx, cy).map(([x, y]) => (
                <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={BOT_PALETTE.S} />
              ))}
            </g>
          ))}

          {art.tear && art.tear.length > 0 && (
            <g className="pixel-bot-tear">
              {art.tear.map(([x, y, ch]) => (
                <rect
                  key={`${x},${y}`}
                  x={x}
                  y={y}
                  width={1}
                  height={1}
                  fill={BOT_PALETTE[ch]}
                />
              ))}
            </g>
          )}
        </svg>

        {art.zzz && (
          <span aria-hidden="true" className="pixel-bot-zzz">
            <span className="pixel-bot-z" style={{ '--d': '0s' } as CssVars}>
              z
            </span>
            <span className="pixel-bot-z" style={{ '--d': '0.8s' } as CssVars}>
              z
            </span>
            <span className="pixel-bot-z" style={{ '--d': '1.6s' } as CssVars}>
              z
            </span>
          </span>
        )}

        {art.confetti &&
          CONFETTI.map((p, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="pixel-bot-confetti"
              style={
                {
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  background: p.color,
                  '--dx': p.dx,
                  '--dy': p.dy,
                  '--rot': `${p.rot}deg`,
                  '--d': `${p.d}s`,
                } as CssVars
              }
            />
          ))}
      </span>
    </span>
  );
}

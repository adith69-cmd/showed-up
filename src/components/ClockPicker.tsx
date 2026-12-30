import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Minus, Plus } from 'lucide-react';

type ActiveHand = 'hour' | 'minute';

const SHORTCUTS = ['06:00', '07:00', '08:00', '12:00', '18:00', '20:00'] as const;

const SIZE = 232;
/** Rendered diameter in CSS px (spec: 220–240px, fits comfortably inside 320–430px canvases). */
const RENDERED = 228;
const CENTER = SIZE / 2;
const RING_R = 104;
const HOUR_LEN = 58;
const MIN_LEN = 84;

function parseHHMM(value: string): { hour24: number; minute: number } {
  const [rawH, rawM] = value.split(':').map(Number);
  const hour24 = Number.isFinite(rawH) ? ((rawH % 24) + 24) % 24 : 7;
  const minute = Number.isFinite(rawM) ? Math.round((rawM % 60) / 5) * 5 % 60 : 0;
  return { hour24, minute };
}

function toHHMM(hour24: number, minute: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  const m = ((minute % 60) + 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function formatShortcutLabel(hhmm: string): string {
  const { hour24, minute } = parseHHMM(hhmm);
  return `${hour24}:${String(minute).padStart(2, '0')}`;
}

/** Distance from point (px, py) to segment (0,0) → (bx, by). */
function distToSegment(px: number, py: number, bx: number, by: number): number {
  const lenSq = bx * bx + by * by;
  if (lenSq === 0) return Math.hypot(px, py);
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
  return Math.hypot(px - t * bx, py - t * by);
}

/** Shortest clockwise-normalized angle from 12 o'clock in degrees [0, 360). */
function angleFromPoint(dx: number, dy: number): number {
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  return (deg + 360) % 360;
}

type ClockPickerProps = {
  /** Local 24h time string, "HH:MM". */
  value: string;
  /** Called whenever the user moves a hand, taps AM/PM, steps, or picks a shortcut. */
  onChange: (next: string) => void;
  /** Optional accessible label for the clock group. */
  ariaLabel?: string;
};

/**
 * Reusable analog + digital time picker (Stage 6).
 * - SVG analog clock (232px) with draggable/tappable lime hour & minute hands
 * - Snaps minute hand to 5-minute increments and hour hand to 1-hour increments
 * - Digital readout with clickable Hour / Minute focus + AM/PM pills
 * - 44px stepper row (−/+ Hour, −/+ Minute) + quick shortcuts
 * - Works with touch (pointer events), mouse, and keyboard arrow keys
 */
export function ClockPicker({
  value,
  onChange,
  ariaLabel = 'Choose daily show-up time',
}: ClockPickerProps) {
  const { hour24, minute } = parseHHMM(value);
  const isPM = hour24 >= 12;
  const hour12 = hour24 % 12 || 12;

  const [activeHand, setActiveHand] = useState<ActiveHand>('hour');
  const [dragging, setDragging] = useState<ActiveHand | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const hourAngle = ((hour12 % 12) + minute / 60) * 30;
  const minuteAngle = minute * 6;

  const setFromAngle = useCallback(
    (hand: ActiveHand, angleDeg: number) => {
      if (hand === 'hour') {
        const snapped12 = Math.round(angleDeg / 30) % 12; // 0 = 12 o'clock
        const nextHour24 = isPM ? snapped12 + 12 : snapped12;
        onChange(toHHMM(nextHour24, minute));
      } else {
        const snappedMin = (Math.round(angleDeg / 30) * 5) % 60;
        onChange(toHHMM(hour24, snappedMin));
      }
    },
    [hour24, isPM, minute, onChange],
  );

  const getLocalCoords = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const scaleX = SIZE / rect.width;
    const scaleY = SIZE / rect.height;
    return {
      dx: (clientX - rect.left) * scaleX - CENTER,
      dy: (clientY - rect.top) * scaleY - CENTER,
    };
  };

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const coords = getLocalCoords(event.clientX, event.clientY);
    if (!coords) return;

    const hrRad = ((hourAngle - 90) * Math.PI) / 180;
    const minRad = ((minuteAngle - 90) * Math.PI) / 180;
    const hrDist = distToSegment(
      coords.dx,
      coords.dy,
      Math.cos(hrRad) * HOUR_LEN,
      Math.sin(hrRad) * HOUR_LEN,
    );
    const minDist = distToSegment(
      coords.dx,
      coords.dy,
      Math.cos(minRad) * MIN_LEN,
      Math.sin(minRad) * MIN_LEN,
    );

    let target: ActiveHand = activeHand;
    if (hrDist < 22 && hrDist <= minDist) target = 'hour';
    else if (minDist < 22) target = 'minute';

    setActiveHand(target);
    setDragging(target);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setFromAngle(target, angleFromPoint(coords.dx, coords.dy));
  };

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const coords = getLocalCoords(event.clientX, event.clientY);
    if (!coords) return;
    setFromAngle(dragging, angleFromPoint(coords.dx, coords.dy));
  };

  const handlePointerEnd = (event: PointerEvent<SVGSVGElement>) => {
    if (dragging) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
      setDragging(null);
    }
  };

  const stepHour = (delta: number) => {
    setActiveHand('hour');
    onChange(toHHMM(hour24 + delta, minute));
  };

  const stepMinute = (delta: number) => {
    setActiveHand('minute');
    const total = hour24 * 60 + minute + delta;
    const wrapped = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
    onChange(toHHMM(Math.floor(wrapped / 60), wrapped % 60));
  };

  const setMeridiem = (pm: boolean) => {
    if (pm === isPM) return;
    const nextHour = pm ? (hour24 % 12) + 12 : hour24 % 12;
    onChange(toHHMM(nextHour, minute));
  };

  const handleDigitKey = (hand: ActiveHand) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (hand === 'hour') stepHour(1);
      else stepMinute(5);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
      event.preventDefault();
      if (hand === 'hour') stepHour(-1);
      else stepMinute(-5);
    }
  };

  const hourEnd = {
    x: CENTER + Math.sin((hourAngle * Math.PI) / 180) * HOUR_LEN,
    y: CENTER - Math.cos((hourAngle * Math.PI) / 180) * HOUR_LEN,
  };
  const minEnd = {
    x: CENTER + Math.sin((minuteAngle * Math.PI) / 180) * MIN_LEN,
    y: CENTER - Math.cos((minuteAngle * Math.PI) / 180) * MIN_LEN,
  };
  const handTransition = dragging
    ? undefined
    : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div className="flex flex-col items-center" role="group" aria-label={ariaLabel}>
      {/* Analog clock face (232px diameter, fits cleanly inside 320–430px canvases) */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width={RENDERED}
        height={RENDERED}
        className="h-auto w-[228px] max-w-full touch-none select-none cursor-pointer"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        aria-hidden="true"
      >
        {/* Outer dial + thin lime ring */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RING_R}
          fill="#0E1410"
          stroke="#B7FF00"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RING_R - 8}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.06"
          strokeWidth="1"
        />

        {/* 12 tick marks */}
        {Array.from({ length: 12 }).map((_, i) => {
          const deg = i * 30;
          const rad = (deg * Math.PI) / 180;
          const isCardinal = i % 3 === 0;
          const outer = RING_R - 6;
          const inner = isCardinal ? RING_R - 18 : RING_R - 13;
          return (
            <line
              key={i}
              x1={CENTER + Math.sin(rad) * inner}
              y1={CENTER - Math.cos(rad) * inner}
              x2={CENTER + Math.sin(rad) * outer}
              y2={CENTER - Math.cos(rad) * outer}
              stroke={isCardinal ? '#B7FF00' : '#A4AEA5'}
              strokeOpacity={isCardinal ? 0.85 : 0.45}
              strokeWidth={isCardinal ? 2.5 : 1.5}
              strokeLinecap="round"
            />
          );
        })}

        {/* Minute hand */}
        <g
          style={{
            transform: `rotate(${minuteAngle}deg)`,
            transformOrigin: `${CENTER}px ${CENTER}px`,
            transition: handTransition,
          }}
        >
          <line
            x1={CENTER}
            y1={CENTER}
            x2={CENTER}
            y2={CENTER - MIN_LEN}
            stroke="#B7FF00"
            strokeOpacity={activeHand === 'minute' ? 1 : 0.72}
            strokeWidth={activeHand === 'minute' ? 4 : 3}
            strokeLinecap="round"
          />
          <circle
            cx={CENTER}
            cy={CENTER - MIN_LEN}
            r={activeHand === 'minute' ? 7 : 5}
            fill="#B7FF00"
          />
        </g>

        {/* Hour hand */}
        <g
          style={{
            transform: `rotate(${hourAngle}deg)`,
            transformOrigin: `${CENTER}px ${CENTER}px`,
            transition: handTransition,
          }}
        >
          <line
            x1={CENTER}
            y1={CENTER}
            x2={CENTER}
            y2={CENTER - HOUR_LEN}
            stroke="#B7FF00"
            strokeOpacity={activeHand === 'hour' ? 1 : 0.82}
            strokeWidth={activeHand === 'hour' ? 6 : 5}
            strokeLinecap="round"
          />
          {activeHand === 'hour' && (
            <circle cx={CENTER} cy={CENTER - HOUR_LEN} r={6} fill="#B7FF00" />
          )}
        </g>

        {/* Subtle invisible hit circles for easier touch feedback */}
        <circle cx={hourEnd.x} cy={hourEnd.y} r={14} fill="transparent" />
        <circle cx={minEnd.x} cy={minEnd.y} r={14} fill="transparent" />

        {/* Center dot */}
        <circle cx={CENTER} cy={CENTER} r={6} fill="#B7FF00" />
        <circle cx={CENTER} cy={CENTER} r={2.5} fill="#101800" />
      </svg>

      {/* Digital readout + AM/PM pills */}
      <div className="mt-4 flex items-center justify-center gap-3">
        <div className="flex items-center rounded-[16px] border border-line bg-black/25 px-3 py-1.5">
          <button
            type="button"
            onClick={() => setActiveHand('hour')}
            onKeyDown={handleDigitKey('hour')}
            aria-label={`Hour ${hour12}. Use arrow keys to adjust.`}
            aria-pressed={activeHand === 'hour'}
            className={[
              'min-h-[44px] min-w-[54px] rounded-[12px] px-1.5 text-[34px] font-extrabold leading-none tabular-nums transition',
              activeHand === 'hour' ? 'bg-lime/15 text-lime' : 'text-cream hover:bg-white/[0.05]',
            ].join(' ')}
          >
            {String(hour12).padStart(2, '0')}
          </button>
          <span className="px-0.5 text-[30px] font-extrabold leading-none text-muted">:</span>
          <button
            type="button"
            onClick={() => setActiveHand('minute')}
            onKeyDown={handleDigitKey('minute')}
            aria-label={`Minute ${String(minute).padStart(2, '0')}. Use arrow keys to adjust in 5 minute steps.`}
            aria-pressed={activeHand === 'minute'}
            className={[
              'min-h-[44px] min-w-[54px] rounded-[12px] px-1.5 text-[34px] font-extrabold leading-none tabular-nums transition',
              activeHand === 'minute' ? 'bg-lime/15 text-lime' : 'text-cream hover:bg-white/[0.05]',
            ].join(' ')}
          >
            {String(minute).padStart(2, '0')}
          </button>
        </div>

        <div className="flex flex-col gap-1.5" role="group" aria-label="AM or PM">
          <button
            type="button"
            onClick={() => setMeridiem(false)}
            aria-pressed={!isPM}
            className={[
              'min-h-[44px] min-w-[52px] rounded-full border px-3 text-caption font-extrabold transition',
              !isPM
                ? 'border-lime bg-lime text-ink shadow-btn-lime'
                : 'border-line bg-white/[0.04] text-muted hover:text-cream',
            ].join(' ')}
          >
            AM
          </button>
          <button
            type="button"
            onClick={() => setMeridiem(true)}
            aria-pressed={isPM}
            className={[
              'min-h-[44px] min-w-[52px] rounded-full border px-3 text-caption font-extrabold transition',
              isPM
                ? 'border-lime bg-lime text-ink shadow-btn-lime'
                : 'border-line bg-white/[0.04] text-muted hover:text-cream',
            ].join(' ')}
          >
            PM
          </button>
        </div>
      </div>

      {/* Stepper row */}
      <div className="mt-4 grid w-full grid-cols-1 gap-2 min-[360px]:grid-cols-2 min-[360px]:gap-2.5">
        <div className="flex items-center justify-between gap-1 rounded-[14px] border border-line bg-black/20 p-1">
          <button
            type="button"
            onClick={() => stepHour(-1)}
            aria-label="Subtract 1 hour"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[11px] bg-white/[0.05] text-cream transition hover:bg-white/[0.1] active:scale-95"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <span className="text-caption-sm font-bold text-muted">Hour</span>
          <button
            type="button"
            onClick={() => stepHour(1)}
            aria-label="Add 1 hour"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[11px] bg-white/[0.05] text-cream transition hover:bg-white/[0.1] active:scale-95"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-1 rounded-[14px] border border-line bg-black/20 p-1">
          <button
            type="button"
            onClick={() => stepMinute(-5)}
            aria-label="Subtract 5 minutes"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[11px] bg-white/[0.05] text-cream transition hover:bg-white/[0.1] active:scale-95"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <span className="text-caption-sm font-bold text-muted">Min</span>
          <button
            type="button"
            onClick={() => stepMinute(5)}
            aria-label="Add 5 minutes"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[11px] bg-white/[0.05] text-cream transition hover:bg-white/[0.1] active:scale-95"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Quick shortcuts */}
      <div className="mt-3.5 grid w-full grid-cols-3 gap-1.5" aria-label="Quick times">
        {SHORTCUTS.map((shortcut) => {
          const active = value === shortcut;
          return (
            <button
              key={shortcut}
              type="button"
              onClick={() => onChange(shortcut)}
              aria-pressed={active}
              className={[
                'min-h-[44px] w-full rounded-full border px-2 text-caption-sm font-bold tabular-nums transition',
                active
                  ? 'border-lime bg-lime text-ink shadow-btn-lime'
                  : 'border-line bg-white/[0.03] text-muted hover:border-lime/30 hover:text-cream',
              ].join(' ')}
            >
              {formatShortcutLabel(shortcut)}
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-center text-caption-sm text-muted">
        Drag a hand, tap the dial, or use arrow keys. Moving: {activeHand}.
      </p>
    </div>
  );
}

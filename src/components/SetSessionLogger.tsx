import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  RotateCcw,
  SkipForward,
  Timer,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { findExercise, mergeExercises } from '../data/exercises';
import { useSheetHost } from '../hooks/useSheetHost';
import { formatClock } from '../lib/date';
import { TIER_LABEL, type PlannedItem, type TodaySession } from '../lib/types';
import { useAppStore } from '../store/appStore';

const RING_R = 52;
const RING_CIRC = 2 * Math.PI * RING_R;

type SetSessionLoggerProps = {
  session: TodaySession;
  onFinish: (payload: {
    durationMin: number;
    exercisesDone: string[];
    totalSetsDone: number;
  }) => void;
  onUseTimerFallback: () => void;
};

/**
 * Hevy-style set-by-set session logger (Stage 7).
 * - Session name, small elapsed timer, tier badge, big lime progress ring (% sets done)
 * - Exercise cards with editable set rows (reps + lime check button)
 * - Completed exercises collapse to one line (tap to expand)
 * - Optional 60s rest timer pill after each completed set
 * - Sticky bottom bar: Finish session (disabled until >=1 set done) + Skip exercise
 */
export function SetSessionLogger({
  session,
  onFinish,
  onUseTimerFallback,
}: SetSessionLoggerProps) {
  const host = useSheetHost();
  // The shell's portal host ref attaches during commit; re-render once before
  // paint so a cold load straight onto /session still portals the action bar.
  const [hostReady, setHostReady] = useState(false);
  useLayoutEffect(() => {
    setHostReady(true);
  }, []);
  const customExercises = useAppStore((state) => state.customExercises);
  const allExercises = useMemo(() => mergeExercises(customExercises), [customExercises]);

  const [items, setItems] = useState<PlannedItem[]>(() =>
    session.items.map((item) => ({
      exerciseId: item.exerciseId,
      sets: item.sets.map((s) => ({ reps: s.reps, done: false })),
    })),
  );
  const [skippedIds, setSkippedIds] = useState<number[]>([]);
  const [expandedOverrides, setExpandedOverrides] = useState<Record<number, boolean>>({});
  const [elapsedSec, setElapsedSec] = useState(0);

  // Rest timer pill state (optional 60s countdown after checking off a set).
  const [restPromptOpen, setRestPromptOpen] = useState(false);
  const [restRemaining, setRestRemaining] = useState(0);
  const [restDeadline, setRestDeadline] = useState<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Deadline-based rest countdown so it stays accurate in throttled tabs.
  useEffect(() => {
    if (restDeadline == null) return;
    const tick = () => {
      const next = Math.max(0, Math.ceil((restDeadline - Date.now()) / 1000));
      setRestRemaining(next);
      if (next <= 0) {
        setRestDeadline(null);
        setRestPromptOpen(false);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [restDeadline]);

  const activeItems = items.map((item, idx) => ({ item, idx }));
  // Completed sets always count (even if the rest of that exercise is skipped).
  // Skipping removes only the skipped exercise's remaining open sets from the target.
  const completedSets = items.reduce(
    (sum, item) => sum + item.sets.filter((s) => s.done).length,
    0,
  );
  const totalSets = items.reduce(
    (sum, item, idx) =>
      skippedIds.includes(idx) ? sum : sum + item.sets.filter((s) => !s.done).length,
    completedSets,
  );
  const pct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

  // Next incomplete exercise index for "Skip exercise" and visual highlight.
  const nextActiveIdx = items.findIndex(
    (item, idx) => !skippedIds.includes(idx) && item.sets.some((s) => !s.done),
  );

  const toggleSet = (itemIdx: number, setIdx: number) => {
    const willComplete = !items[itemIdx].sets[setIdx].done;
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== itemIdx) return item;
        return {
          ...item,
          sets: item.sets.map((s, si) => (si === setIdx ? { ...s, done: !s.done } : s)),
        };
      }),
    );
    if (willComplete) {
      setRestPromptOpen(true);
      setRestDeadline(null);
      setRestRemaining(0);
    }
  };

  const updateReps = (itemIdx: number, setIdx: number, reps: string) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== itemIdx) return item;
        return {
          ...item,
          sets: item.sets.map((s, si) => (si === setIdx ? { ...s, reps } : s)),
        };
      }),
    );
  };

  const handleSkipExercise = () => {
    if (nextActiveIdx === -1) return;
    setSkippedIds((prev) => [...prev, nextActiveIdx]);
  };

  const handleRestoreExercise = (itemIdx: number) => {
    setSkippedIds((prev) => prev.filter((idx) => idx !== itemIdx));
    setExpandedOverrides((prev) => ({ ...prev, [itemIdx]: true }));
  };

  const handleFinish = () => {
    if (completedSets < 1) return;
    const exercisesDone = items
      .filter((item) => item.sets.some((s) => s.done))
      .map((item) => findExercise(allExercises, item.exerciseId)?.name ?? 'Exercise');
    const actualMin = Math.max(1, Math.round(elapsedSec / 60));
    onFinish({
      durationMin: actualMin,
      exercisesDone,
      totalSetsDone: completedSets,
    });
  };

  // Bottom action bar is portaled into the active shell so it truly stays pinned
  // to the bottom of the viewport / 430px phone canvas and clears the content.
  const actionBar = (
    <div
      className="pointer-events-none absolute inset-x-0 z-40 flex justify-center px-5"
      style={{ bottom: 'calc(12px + env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex w-full max-w-[600px] flex-col gap-2 rounded-[20px] border border-white/10 bg-[#0B100C]/92 p-2.5 shadow-nav backdrop-blur-xl">
        <button
          type="button"
          onClick={handleFinish}
          disabled={completedSets < 1}
          className="btn-primary h-[52px] w-full"
        >
          <Check size={17} strokeWidth={3} aria-hidden="true" />
          Finish session
        </button>
        <button
          type="button"
          onClick={handleSkipExercise}
          disabled={nextActiveIdx === -1}
          className="btn-secondary min-h-[44px] w-full gap-1.5 text-caption"
        >
          <SkipForward size={15} aria-hidden="true" />
          Skip exercise
        </button>
      </div>
    </div>
  );

  return (
    <>
    <div className="mx-auto w-full max-w-[680px] pb-40">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          to="/train"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption font-bold text-cream transition hover:border-lime/30 hover:text-lime"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Train
        </Link>
        <button
          type="button"
          onClick={onUseTimerFallback}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption-sm font-bold text-muted hover:text-cream"
        >
          <Timer size={14} aria-hidden="true" />
          Simple timer
        </button>
      </div>

      {/* Header card with progress ring */}
      <section className="card mb-4 flex items-center gap-4 border-lime/25">
        <div className="relative h-[120px] w-[120px] shrink-0">
          <svg
            viewBox="0 0 120 120"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`${pct}% of sets completed`}
          >
            <circle
              cx="60"
              cy="60"
              r={RING_R}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r={RING_R}
              fill="none"
              stroke="#B7FF00"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_CIRC}
              strokeDashoffset={RING_CIRC * (1 - pct / 100)}
              className="transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[24px] font-extrabold leading-none text-lime tabular-nums">
              {pct}%
            </span>
            <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
              {completedSets}/{totalSets} sets
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center rounded-full border border-lime/30 bg-lime/10 px-2.5 py-0.5 text-caption-sm font-bold text-lime">
            {TIER_LABEL[session.tier]}
          </span>
          <h1 className="mt-2 truncate text-heading-lg text-cream">{session.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-caption font-semibold text-muted tabular-nums">
            <Clock size={13} className="text-lime" aria-hidden="true" />
            Elapsed: {formatClock(elapsedSec)}
          </p>
        </div>
      </section>

      {/* Optional 60s rest timer pill: tap to start, or skip */}
      {restPromptOpen && (
        <div
          className="mb-4 flex items-center justify-between gap-2 rounded-full border border-lime/30 bg-lime/[0.08] py-1 pl-4 pr-1.5"
          aria-label="Rest timer"
        >
          {restRemaining > 0 ? (
            <>
              <span
                className="flex items-center gap-2 text-caption font-bold text-lime tabular-nums"
                aria-live="off"
              >
                <Timer size={15} aria-hidden="true" />
                Rest: {formatClock(restRemaining)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setRestDeadline(null);
                  setRestRemaining(0);
                  setRestPromptOpen(false);
                }}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-line bg-black/25 px-3.5 text-caption-sm font-bold text-cream hover:text-lime"
              >
                Skip rest
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setRestDeadline(Date.now() + 60_000);
                  setRestRemaining(60);
                }}
                className="inline-flex min-h-[44px] flex-1 items-center gap-1.5 text-left text-caption font-bold text-lime"
              >
                <Timer size={15} aria-hidden="true" />
                Rest 60s
              </button>
              <button
                type="button"
                onClick={() => setRestPromptOpen(false)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-line bg-black/25 px-3.5 text-caption-sm font-bold text-cream hover:text-lime"
              >
                <X size={14} aria-hidden="true" />
                Skip
              </button>
            </>
          )}
        </div>
      )}

      {/* Exercise cards */}
      <ul className="space-y-3">
        {activeItems.map(({ item, idx }) => {
          const ex = findExercise(allExercises, item.exerciseId);
          const isSkipped = skippedIds.includes(idx);
          const allDone = item.sets.every((s) => s.done);
          // Only the next active exercise starts expanded; finished, skipped, and
          // upcoming exercises start collapsed to one line (tap to expand).
          const defaultExpanded = !allDone && !isSkipped && idx === nextActiveIdx;
          const isExpandedCard =
            expandedOverrides[idx] !== undefined ? expandedOverrides[idx] : defaultExpanded;
          const firstOpenSet = item.sets.findIndex((s) => !s.done);

          return (
            <li
              key={`${item.exerciseId}-${idx}`}
              className={[
                'card p-4 transition',
                isSkipped
                  ? 'opacity-55'
                  : allDone
                    ? 'border-lime/30 bg-lime/[0.04]'
                    : idx === nextActiveIdx
                      ? 'border-lime/35'
                      : '',
              ].join(' ')}
            >
              {isSkipped ? (
                <div className="flex min-h-[44px] w-full items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-body font-bold text-cream">
                        {ex?.name ?? 'Exercise'}
                      </span>
                      {ex && (
                        <span className="rounded-full border border-line bg-white/[0.04] px-2 py-0.5 text-[10px] font-bold capitalize text-muted">
                          {ex.muscle}
                        </span>
                      )}
                      <span className="rounded-full border border-line bg-black/25 px-2 py-0.5 text-[10px] font-bold text-muted">
                        Skipped
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreExercise(idx)}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-lime/30 bg-lime/[0.08] px-3 text-caption-sm font-bold text-lime transition hover:bg-lime/15"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    Restore
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOverrides((prev) => ({ ...prev, [idx]: !isExpandedCard }))
                  }
                  aria-expanded={isExpandedCard}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-body font-bold text-cream">
                        {ex?.name ?? 'Exercise'}
                      </span>
                      {ex && (
                        <span className="rounded-full border border-line bg-white/[0.04] px-2 py-0.5 text-[10px] font-bold capitalize text-muted">
                          {ex.muscle}
                        </span>
                      )}
                      {allDone && (
                        <span className="rounded-full bg-lime/15 px-2 py-0.5 text-[10px] font-bold text-lime">
                          Done
                        </span>
                      )}
                    </p>
                    {!isExpandedCard && (
                      <p className="mt-0.5 text-caption-sm text-muted">
                        {item.sets.filter((s) => s.done).length}/{item.sets.length} sets checked
                      </p>
                    )}
                  </div>
                  {isExpandedCard ? (
                    <ChevronUp size={18} className="shrink-0 text-muted" aria-hidden="true" />
                  ) : (
                    <ChevronDown size={18} className="shrink-0 text-muted" aria-hidden="true" />
                  )}
                </button>
              )}

              {isExpandedCard && !isSkipped && (
                <div className="mt-3 space-y-2 border-t border-line pt-3">
                  {item.sets.map((set, setIdx) => {
                    const isNext = idx === nextActiveIdx && setIdx === firstOpenSet;
                    return (
                      <div
                        key={setIdx}
                        className={[
                          'flex items-center gap-2.5 rounded-[12px] border px-2.5 py-2 transition',
                          set.done
                            ? 'border-lime/35 bg-lime/10'
                            : isNext
                              ? 'border-lime/30 bg-black/30'
                              : 'border-line bg-black/20',
                        ].join(' ')}
                      >
                        <span
                          className={`w-11 shrink-0 text-caption-sm font-bold ${
                            set.done ? 'text-lime' : 'text-muted'
                          }`}
                        >
                          Set {setIdx + 1}
                        </span>
                        <input
                          type="text"
                          value={set.reps}
                          onChange={(e) => updateReps(idx, setIdx, e.target.value)}
                          aria-label={`${ex?.name ?? 'Exercise'} set ${setIdx + 1} reps`}
                          maxLength={16}
                          className="h-10 min-w-0 flex-1 rounded-[10px] border border-line bg-black/30 px-3 text-caption font-semibold text-cream focus:border-lime/50 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => toggleSet(idx, setIdx)}
                          aria-pressed={set.done}
                          aria-label={`Mark set ${setIdx + 1} ${set.done ? 'incomplete' : 'done'}`}
                          className={[
                            'grid h-11 w-11 shrink-0 place-items-center rounded-[12px] border transition active:scale-95',
                            set.done
                              ? 'border-lime bg-lime text-ink shadow-btn-lime'
                              : 'border-line bg-white/[0.05] text-muted hover:border-lime/40 hover:text-lime',
                          ].join(' ')}
                        >
                          <Check size={18} strokeWidth={3} aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ul>

    </div>
    {hostReady && host?.current ? createPortal(actionBar, host.current) : null}
    </>
  );
}

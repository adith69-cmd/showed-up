import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock, Pause, Play, RotateCcw, Sparkles, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { estimateDurationMin, findExercise, mergeExercises } from '../data/exercises';
import { useShellLayout } from '../hooks/useShellLayout';
import { formatClock } from '../lib/date';
import { TIER_LABEL, type TodaySession } from '../lib/types';
import { useAppStore } from '../store/appStore';

const RING_RADIUS = 102;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

type TimerSessionLoggerProps = {
  session: TodaySession;
  onFinish: (payload: { durationMin: number; exercisesDone: string[] }) => void;
};

/**
 * Simple timer fast lane (Stage 7) for walk / stretch / mobility templates.
 * Set-based plans use SetSessionLogger instead; this screen skips set rows and
 * lets any timer template finish with one lime Done button at any time
 * ("no stopwatch police"). Finishing records the session's auto-assigned tier.
 */
export function TimerSessionLogger({ session, onFinish }: TimerSessionLoggerProps) {
  const isExpanded = useShellLayout() === 'expanded';
  const customExercises = useAppStore((state) => state.customExercises);
  const allExercises = useMemo(() => mergeExercises(customExercises), [customExercises]);

  const totalMin =
    session.durationMin && session.durationMin > 0
      ? session.durationMin
      : Math.max(1, estimateDurationMin(session.items, allExercises));
  const totalSec = totalMin * 60;

  const [remainingSec, setRemainingSec] = useState(totalSec);
  const [isRunning, setIsRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);
  const deadlineRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isRunning) return;
    const tick = () => {
      if (deadlineRef.current == null) return;
      const next = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setRemainingSec(next);
      if (next <= 0) {
        deadlineRef.current = null;
        setIsRunning(false);
        setTimerDone(true);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const elapsedSec = Math.max(0, totalSec - remainingSec);
  const progress = timerDone ? 1 : Math.min(1, Math.max(0, elapsedSec / totalSec));
  const isPaused = !isRunning && !timerDone && remainingSec < totalSec;
  const statusLabel = timerDone ? 'Time’s up' : isRunning ? 'In motion' : isPaused ? 'Paused' : 'Ready';
  const subLabel = timerDone ? 'LOCK IT IN' : isRunning ? 'IN MOTION' : isPaused ? 'PAUSED' : 'READY';

  const toggleTimer = () => {
    if (isRunning) {
      const pausedRemaining =
        deadlineRef.current != null
          ? Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
          : remainingSec;
      deadlineRef.current = null;
      setRemainingSec(pausedRemaining);
      setIsRunning(false);
      return;
    }
    if (remainingSec <= 0) return;
    deadlineRef.current = Date.now() + remainingSec * 1000;
    setTimerDone(false);
    setIsRunning(true);
  };

  const resetTimer = () => {
    deadlineRef.current = null;
    setIsRunning(false);
    setTimerDone(false);
    setRemainingSec(totalSec);
  };

  const handleDone = () => {
    const rounded = Math.round(elapsedSec / 60);
    const durationMin = timerDone ? totalMin : Math.min(totalMin, Math.max(1, rounded));
    const exercisesDone = session.items
      .map((item) => findExercise(allExercises, item.exerciseId)?.name)
      .filter((name): name is string => Boolean(name));
    onFinish({ durationMin, exercisesDone });
  };

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <div className="mb-5 flex items-center justify-between gap-3">
        <Link
          to="/train"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption font-bold text-cream transition hover:border-lime/30 hover:text-lime"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Train
        </Link>
        <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-lime/25 bg-lime/[0.08] px-3 text-caption-sm font-bold text-lime">
          <Sparkles size={13} aria-hidden="true" />
          {TIER_LABEL[session.tier]} · counts the same
        </span>
      </div>

      <div
        className={
          isExpanded ? 'grid grid-cols-[1.02fr_0.98fr] items-start gap-4' : 'space-y-4'
        }
      >
        <section className="card" aria-labelledby="fast-lane-heading">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow text-lime">Timer fast lane</p>
            <span
              className={[
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-caption-sm font-bold',
                timerDone || isRunning
                  ? 'border-lime/30 bg-lime/10 text-lime'
                  : isPaused
                    ? 'border-line bg-white/[0.04] text-cream'
                    : 'border-line bg-white/[0.04] text-muted',
              ].join(' ')}
            >
              {statusLabel}
            </span>
          </div>
          <h1 id="fast-lane-heading" className="mt-2 text-heading text-cream">
            {session.name}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption font-semibold text-muted tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} className="text-lime" aria-hidden="true" />
              Elapsed: {formatClock(elapsedSec)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{totalMin} min template</span>
          </p>

          <div className="relative mx-auto mt-4 grid h-[228px] w-[228px] place-items-center">
            {isRunning && (
              <span
                aria-hidden="true"
                className="animate-ring-glow absolute inset-5 rounded-full bg-lime/10 blur-2xl"
              />
            )}
            <svg
              viewBox="0 0 240 240"
              className="relative h-full w-full -rotate-90"
              role="img"
              aria-label={`${formatClock(remainingSec)} remaining of ${totalMin} minutes`}
            >
              <circle
                cx="120"
                cy="120"
                r={RING_RADIUS}
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="14"
              />
              <circle
                cx="120"
                cy="120"
                r={RING_RADIUS}
                fill="none"
                stroke="#B7FF00"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[42px] font-extrabold leading-none tracking-[-0.04em] text-cream tabular-nums">
                {formatClock(remainingSec)}
              </span>
              <span className="mt-2 text-caption-sm font-bold uppercase tracking-[0.16em] text-muted">
                {subLabel}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            <button type="button" onClick={handleDone} className="btn-primary">
              <Check size={18} strokeWidth={3} aria-hidden="true" />
              Done
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={toggleTimer}
                aria-pressed={isRunning}
                disabled={timerDone}
                className="btn-secondary min-h-[48px] gap-1.5 px-2.5 text-caption"
              >
                {isRunning ? (
                  <Pause size={15} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                )}
                {isRunning ? 'Pause' : isPaused ? 'Resume' : 'Start timer'}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                disabled={remainingSec === totalSec && !isRunning && !timerDone}
                className="btn-secondary min-h-[48px] gap-1.5 px-2.5 text-caption"
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reset timer
              </button>
            </div>
            <p className="pt-1 text-center text-caption-sm text-muted">
              No stopwatch police. Tap Done whenever you&rsquo;re ready &mdash; it logs today&rsquo;s
              checkmark at your {TIER_LABEL[session.tier]} tier.
            </p>
          </div>
        </section>

        <section className="card" aria-labelledby="fast-lane-plan-heading">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow text-lime">Today&rsquo;s plan</p>
            <span className="shrink-0 rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-caption-sm font-bold text-muted">
              {session.items.length} {session.items.length === 1 ? 'move' : 'moves'} · {totalMin} min
            </span>
          </div>
          <h2 id="fast-lane-plan-heading" className="mt-2 text-heading text-cream">
            {session.name}
          </h2>
          <p className="mt-1 text-caption text-muted">
            Keep it loose. Move at your pace and follow along in any order.
          </p>

          <ol className="mt-4 space-y-2.5">
            {session.items.map((item, index) => {
              const ex = findExercise(allExercises, item.exerciseId);
              const reps = item.sets[0]?.reps;
              return (
                <li
                  key={`${item.exerciseId}-${index}`}
                  className="flex items-center gap-3 rounded-[14px] border border-line bg-black/20 p-3"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-line bg-white/[0.04] text-caption-sm font-extrabold text-muted"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-body font-semibold text-cream">
                    {ex?.name ?? 'Exercise'}
                  </span>
                  {reps && (
                    <span className="shrink-0 text-caption-sm font-bold text-muted">{reps}</span>
                  )}
                </li>
              );
            })}
          </ol>

          <div className="mt-4 flex items-start gap-2.5 rounded-[14px] border border-lime/20 bg-lime/[0.06] p-3.5 text-caption text-muted">
            <Timer size={15} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
            <span>
              <span className="font-bold text-cream">
                {TIER_LABEL[session.tier]} counts the same as Full.
              </span>{' '}
              Timer templates skip the set checklist &mdash; one Done button is all it takes.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}

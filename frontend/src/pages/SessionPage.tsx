import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Home,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { CheckInCelebration } from '../components/CheckInCelebration';
import { PostComposer } from '../components/PostComposer';
import { ManualLogSheet, type ManualLogPayload } from '../components/ManualLogSheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { SetSessionLogger } from '../components/SetSessionLogger';
import { TimerSessionLogger } from '../components/TimerSessionLogger';
import { resolveActiveTier } from '../data/exercises';
import { useShellLayout } from '../hooks/useShellLayout';
import { useTodayKey } from '../hooks/useTodayKey';
import { getComebackStatus, resolveStartedOn } from '../lib/comeback';
import { selfMember } from '../lib/crew';
import { formatClock } from '../lib/date';
import { identityForDefault } from '../lib/defaults';
import { exerciseDetail, getTodaySessions } from '../lib/sessionTemplates';
import { getCheckInForDate } from '../lib/streak';
import {
  isWorkoutTier,
  TIER_LABEL,
  WORKOUT_TIERS,
  type CheckIn,
  type Profile,
  type StreakState,
  type WorkoutTier,
} from '../lib/types';
import { getLiveStats, useAppStore } from '../store/appStore';

const RING_RADIUS = 102;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

type CelebrationSnapshot = {
  checkIn: CheckIn;
  evidenceCount: number;
  streak: StreakState;
  comeback: boolean;
};

/**
 * `/session` opens today's active plan card:
 * - auto-shortened Minimum after a missed day (never miss twice),
 * - otherwise today's saved custom session at its auto-assigned tier,
 * - otherwise the pre-decided Full session.
 */
export function SessionIndexRedirect() {
  const profile = useAppStore((state) => state.profile);
  const crew = useAppStore((state) => state.crew);
  const checkIns = useAppStore((state) => state.checkIns);
  const graceUses = useAppStore((state) => state.graceUses);
  const todaySession = useAppStore((state) => state.todaySession);
  const today = useTodayKey();

  if (!profile) return null;
  const comeback = getComebackStatus({
    checkIns,
    graceUses,
    selfMemberId: selfMember(crew)?.id,
    startedOn: resolveStartedOn(profile.startedOn, checkIns, today),
    today,
  });
  const activeTier = resolveActiveTier(comeback.comebackPending, todaySession);
  return <Navigate to={`/session/${activeTier}`} replace />;
}

export function SessionPage() {
  const { tier } = useParams<{ tier: string }>();
  const profile = useAppStore((state) => state.profile);

  if (!isWorkoutTier(tier)) return <Navigate to="/session/full" replace />;
  if (!profile) return null;

  // Keying by tier gives every tier a fresh timer and clean manual-log state.
  return <SessionRunner key={tier} tier={tier} profile={profile} />;
}

function SessionRunner({ tier, profile }: { tier: WorkoutTier; profile: Profile }) {
  const isExpanded = useShellLayout() === 'expanded';
  const today = useTodayKey();
  const checkIns = useAppStore((state) => state.checkIns);
  const graceUses = useAppStore((state) => state.graceUses);
  const crew = useAppStore((state) => state.crew);
  const todaySession = useAppStore((state) => state.todaySession);
  const recordCheckIn = useAppStore((state) => state.recordCheckIn);
  const refreshStreak = useAppStore((state) => state.refreshStreak);
  const [forceTimer, setForceTimer] = useState(false);

  const { plan, byTier } = getTodaySessions(profile);
  const template = byTier[tier];
  const totalSec = template.durationMin * 60;

  const selfId = selfMember(crew)?.id;
  const startedOn = resolveStartedOn(profile.startedOn, checkIns, today);
  const comeback = getComebackStatus({
    checkIns,
    graceUses,
    selfMemberId: selfId,
    startedOn,
    today,
  });
  const isComebackPick = comeback.comebackPending && tier === 'minimum';

  const [remainingSec, setRemainingSec] = useState(totalSec);
  const [isRunning, setIsRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationSnapshot | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const deadlineRef = useRef<number | null>(null);

  useEffect(() => {
    refreshStreak();
  }, [checkIns, today, refreshStreak]);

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
    const intervalId = window.setInterval(tick, 250);
    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  const todayEntry = useMemo(() => getCheckInForDate(checkIns, today), [checkIns, today]);
  const existingWorkout = todayEntry && todayEntry.tier !== 'rest' ? todayEntry : null;

  if (celebration) {
    if (showComposer) return <PostComposer checkIn={celebration.checkIn} session={todaySession} sessionTitle={todaySession?.name ?? plan.name} />;
    return (
      <CheckInCelebration
        checkIn={celebration.checkIn}
        evidenceCount={celebration.evidenceCount}
        streak={celebration.streak}
        identityStatement={identityForDefault(profile.identityStatement)}
        comeback={celebration.comeback}
        onContinue={() => setShowComposer(true)}
      />
    );
  }

  if (existingWorkout) {
    return (
      <div className="mx-auto w-full max-w-[560px]">
        <div className="mb-5">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption font-bold text-cream transition hover:border-lime/30 hover:text-lime"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Home
          </Link>
        </div>
        <section className="card border-lime/25 text-center" aria-labelledby="already-heading">
          <span
            aria-hidden="true"
            className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-lime text-ink shadow-btn-lime"
          >
            <Check size={34} strokeWidth={3.2} />
          </span>
          <p className="eyebrow mt-4 text-lime">Today</p>
          <h1 id="already-heading" className="mt-2 text-display text-cream">
            Already showed up.
          </h1>
          <p className="mx-auto mt-2 max-w-[36ch] text-body text-muted">
            One checkmark a day is plenty. You logged {TIER_LABEL[existingWorkout.tier]} ·{' '}
            {existingWorkout.durationMin} min today. Come back tomorrow for the next one.
          </p>
          <Link to="/" className="btn-primary mt-5">
            <Home size={17} aria-hidden="true" />
            Back home
          </Link>
        </section>
      </div>
    );
  }

  const progress = timerDone
    ? 1
    : Math.min(1, Math.max(0, (totalSec - remainingSec) / totalSec));
  const currentIndex =
    isRunning && progress > 0 && progress < 1
      ? Math.min(template.exercises.length - 1, Math.floor(progress * template.exercises.length))
      : -1;
  const isPaused = !isRunning && !timerDone && remainingSec < totalSec;

  const headerTitle = timerDone ? "Time's up." : isRunning || isPaused ? 'Run it.' : 'Lock in.';
  const headerSubtitle = timerDone
    ? 'You put in the minutes. Lock in the checkmark.'
    : isRunning
      ? "Stay loose. You don't have to be perfect — you just have to be here."
      : isPaused
        ? "Paused. Pick it back up when you're ready, or log what you did."
        : isComebackPick
          ? `${plan.name} · Minimum version · ${template.durationMin} min. Auto-shortened for your comeback — the easiest way back.`
          : `${plan.name} · ${TIER_LABEL[tier]} version · ${template.durationMin} min. Your pre-decided session for today.`;
  const badgeLabel = timerDone ? 'Time’s up' : isRunning ? 'In motion' : isPaused ? 'Paused' : 'Ready';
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

  const finalizeCheckIn = (checkIn: CheckIn | null) => {
    if (!checkIn) return;
    const latest = useAppStore.getState();
    const latestSelfId = selfMember(latest.crew)?.id;
    const stats = getLiveStats(latest.checkIns, today, {
      graceUses: latest.graceUses,
      selfMemberId: latestSelfId,
    });
    const latestComeback = getComebackStatus({
      checkIns: latest.checkIns,
      graceUses: latest.graceUses,
      selfMemberId: latestSelfId,
      startedOn: resolveStartedOn(latest.profile?.startedOn, latest.checkIns, today),
      today,
    });
    setCelebration({
      checkIn,
      evidenceCount: stats.evidenceCount,
      streak: stats.streak,
      comeback: latestComeback.comebackSecured,
    });
  };

  const handleTimerCheckIn = () => {
    const result = recordCheckIn({
      tier,
      date: today,
      durationMin: template.durationMin,
      exercisesDone: template.exercises.map((exercise) => exercise.name),
    });
    finalizeCheckIn(result);
  };

  const handleManualSubmit = (payload: ManualLogPayload) => {
    const result = recordCheckIn({ tier, date: today, ...payload });
    setManualOpen(false);
    finalizeCheckIn(result);
  };

  // Stage 7: a saved todaySession owns the route matching its auto-assigned tier.
  // Set-based plans use the Hevy-style checklist (including Tiny circuits); timer
  // templates (walk / stretch / mobility reset) use the simple timer + Done fast lane.
  // The legacy pre-decided plans (no matching todaySession) keep the circular timer.
  const customSession =
    todaySession && todaySession.tier === tier && todaySession.items.length > 0
      ? todaySession
      : null;

  if (customSession) {
    const handleCustomFinish = ({
      durationMin,
      exercisesDone,
    }: {
      durationMin: number;
      exercisesDone: string[];
    }) => {
      const result = recordCheckIn({
        tier: customSession.tier,
        date: today,
        durationMin,
        exercisesDone,
      });
      finalizeCheckIn(result);
    };

    if (customSession.mode === 'timer' || forceTimer) {
      return (
        <TimerSessionLogger
          key={`${customSession.id}-timer`}
          session={customSession}
          onFinish={handleCustomFinish}
        />
      );
    }

    return (
      <SetSessionLogger
        key={customSession.id}
        session={customSession}
        onUseTimerFallback={() => setForceTimer(true)}
        onFinish={handleCustomFinish}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <div className="mb-5 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption font-bold text-cream transition hover:border-lime/30 hover:text-lime"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Home
        </Link>
        <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-lime/25 bg-lime/[0.08] px-3 text-caption-sm font-bold text-lime">
          <Sparkles size={13} aria-hidden="true" />
          Tiny counts too
        </span>
      </div>

      <ScreenHeader
        eyebrow={`Session · ${TIER_LABEL[tier]}`}
        title={headerTitle}
        subtitle={headerSubtitle}
      />

      {comeback.comebackPending && (
        <div className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-lime/25 bg-lime/[0.07] px-3.5 py-3 text-caption text-muted">
          <Shield size={15} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
          <span>
            <span className="font-bold text-cream">Never miss twice, chat.</span> Today&rsquo;s pick
            is auto-shortened to Minimum ({byTier.minimum.durationMin} min). Full is still here if
            you want it.
          </span>
        </div>
      )}

      <nav aria-label="Session tier" className="card mb-4 flex gap-1.5 p-1.5">
        {WORKOUT_TIERS.map((option) => {
          const active = option === tier;
          const optionTemplate = byTier[option];
          return (
            <Link
              key={option}
              to={`/session/${option}`}
              aria-current={active ? 'page' : undefined}
              className={[
                'flex min-h-[50px] flex-1 flex-col items-center justify-center rounded-[13px] px-2 transition duration-150',
                active
                  ? 'bg-lime text-ink shadow-btn-lime'
                  : 'text-muted hover:bg-white/[0.05] hover:text-cream',
              ].join(' ')}
            >
              <span className="text-caption font-bold">{TIER_LABEL[option]}</span>
              <span
                className={`text-[11px] font-semibold ${active ? 'text-ink/70' : 'opacity-70'}`}
              >
                {optionTemplate.durationMin} min
              </span>
            </Link>
          );
        })}
      </nav>

      {todayEntry?.tier === 'rest' && (
        <div className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-lime/20 bg-lime/[0.06] px-3.5 py-3 text-caption text-muted">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
          <span>
            <span className="font-bold text-cream">Today is marked Rest.</span> Finishing this
            session swaps it for a checkmark. No guilt either way.
          </span>
        </div>
      )}

      <div
        className={
          isExpanded ? 'grid grid-cols-[1.02fr_0.98fr] items-start gap-4' : 'space-y-4'
        }
      >
        <section className="card" aria-labelledby="timer-heading">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow text-lime">Your timer</p>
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
              {badgeLabel}
            </span>
          </div>
          <h2 id="timer-heading" className="mt-2 text-heading text-cream">
            {template.name}
          </h2>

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
              aria-label={`${formatClock(remainingSec)} remaining of ${template.durationMin} minutes`}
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
            {timerDone ? (
              <button type="button" onClick={handleTimerCheckIn} className="btn-primary">
                <Check size={18} strokeWidth={3} aria-hidden="true" />
                Check in
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleTimer}
                aria-pressed={isRunning}
                className="btn-primary"
              >
                {isRunning ? (
                  <Pause size={17} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Play size={17} fill="currentColor" aria-hidden="true" />
                )}
                {isRunning ? 'Pause' : remainingSec < totalSec ? 'Resume' : 'Start timer'}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setManualOpen(true)}
                className="btn-secondary min-h-[48px] gap-1.5 px-2.5 text-caption"
              >
                <ListChecks size={15} className="shrink-0 text-lime" aria-hidden="true" />
                Log manually
              </button>
              <button
                type="button"
                onClick={resetTimer}
                disabled={remainingSec === totalSec && !isRunning && !timerDone}
                className="btn-secondary min-h-[48px] gap-1.5 px-2.5 text-caption"
              >
                <RotateCcw size={15} className="shrink-0" aria-hidden="true" />
                Reset timer
              </button>
            </div>
            <p className="pt-1 text-center text-caption-sm text-muted">
              No stopwatch police. Log manually whenever you&rsquo;re done — or stay for the whole
              timer.
            </p>
          </div>
        </section>

        <section className="card" aria-labelledby="plan-heading">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow text-lime">Today&rsquo;s plan</p>
            <span className="shrink-0 rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-caption-sm font-bold text-muted">
              {template.exercises.length} moves · {template.durationMin} min
            </span>
          </div>
          <h2 id="plan-heading" className="mt-2 text-heading text-cream">
            {plan.name}
          </h2>
          <p className="mt-1 text-caption text-muted">
            {plan.tagline} Follow along in any order, at your own pace.
          </p>

          <ol className="mt-4 space-y-2.5">
            {template.exercises.map((exercise, index) => {
              const isCurrent = index === currentIndex;
              return (
                <li
                  key={exercise.name}
                  className={[
                    'flex items-center gap-3 rounded-[14px] border p-3 transition-colors duration-200',
                    isCurrent ? 'border-lime/40 bg-lime/[0.08]' : 'border-line bg-black/20',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      'grid h-8 w-8 shrink-0 place-items-center rounded-[10px] text-caption-sm font-extrabold',
                      isCurrent
                        ? 'bg-lime text-ink'
                        : 'border border-line bg-white/[0.04] text-muted',
                    ].join(' ')}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1 text-body font-semibold text-cream">
                    {exercise.name}
                  </span>
                  <span className="shrink-0 text-caption-sm font-bold text-muted">
                    {exerciseDetail(exercise)}
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-4 rounded-[14px] border border-lime/20 bg-lime/[0.06] p-3.5 text-caption text-muted">
            <span className="font-bold text-cream">Tiny counts the same as Full.</span> Stop early
            if you need to. Something is always greater than nothing.
          </div>
        </section>
      </div>

      {manualOpen && (
        <ManualLogSheet
          tier={tier}
          template={template}
          onClose={() => setManualOpen(false)}
          onSubmit={handleManualSubmit}
        />
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Flame,
  Moon,
  Pencil,
  Play,
  Shield,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BottomSheet } from '../components/BottomSheet';
import { PixelBotCard } from '../components/PixelBotCard';
import { SessionBuilderSheet } from '../components/SessionBuilderSheet';
import { Toast, type ToastData } from '../components/Toast';
import {
  estimateDurationMin,
  mergeExercises,
  resolveActiveTier,
} from '../data/exercises';
import { useShellLayout } from '../hooks/useShellLayout';
import { useTodayKey } from '../hooks/useTodayKey';
import { getComebackStatus, resolveStartedOn } from '../lib/comeback';
import {
  countCheckedInToday,
  countCrewWorkoutsInDates,
  currentWeekDates,
  getSimulatedEntry,
  selfMember,
} from '../lib/crew';
import { formatTime12h } from '../lib/date';
import { formatDefaultHeader, identityForDefault } from '../lib/defaults';
import { graceRemaining } from '../lib/grace';
import { crewStatusLine } from '../lib/roastCopy';
import { getTodaySessions } from '../lib/sessionTemplates';
import { getLiveStats, useAppStore } from '../store/appStore';
import { pluralize } from '../lib/streak';
import { TIER_LABEL } from '../lib/types';

export function HomePage() {
  const isExpanded = useShellLayout() === 'expanded';
  const navigate = useNavigate();
  const today = useTodayKey();
  const profile = useAppStore((state) => state.profile);
  const crew = useAppStore((state) => state.crew);
  const checkIns = useAppStore((state) => state.checkIns);
  const graceUses = useAppStore((state) => state.graceUses);
  const simulatedCheckIns = useAppStore((state) => state.simulatedCheckIns);
  const todaySession = useAppStore((state) => state.todaySession);
  const customExercises = useAppStore((state) => state.customExercises);
  const ensureSimulatedCrew = useAppStore((state) => state.ensureSimulatedCrew);
  const logRest = useAppStore((state) => state.logRest);
  const refreshStreak = useAppStore((state) => state.refreshStreak);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastIdRef = useRef(0);

  const showToast = (title: string, body?: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, title, body });
  };

  useEffect(() => {
    refreshStreak();
    if (crew) ensureSimulatedCrew(today);
  }, [checkIns, crew, today, refreshStreak, ensureSimulatedCrew]);

  if (!profile) return null;

  const { plan, byTier } = getTodaySessions(profile);
  const selfId = selfMember(crew)?.id;
  const { streak, evidenceCount, todayCheckIn } = getLiveStats(checkIns, today, {
    graceUses,
    selfMemberId: selfId,
  });
  const startedOn = resolveStartedOn(profile.startedOn, checkIns, today);
  const comeback = getComebackStatus({
    checkIns,
    graceUses,
    selfMemberId: selfId,
    startedOn,
    today,
  });
  const graceLeft = crew ? graceRemaining(crew, graceUses, today) : 0;
  // After a missed day, today's pick auto-shortens to Minimum (never miss twice).
  // Otherwise a saved custom session is today's plan at its own auto-assigned tier.
  const allExercises = mergeExercises(customExercises);
  const isComebackShortened = comeback.comebackPending;
  const startTier = resolveActiveTier(isComebackShortened, todaySession);
  const activeTodaySession =
    todaySession && todaySession.tier === startTier ? todaySession : null;
  const activeCustomMin = activeTodaySession
    ? estimateDurationMin(activeTodaySession.items, allExercises, activeTodaySession.durationMin)
    : 0;
  const comebackMin =
    activeTodaySession && startTier === 'minimum'
      ? activeCustomMin
      : byTier.minimum.durationMin;
  const tinyMin =
    todaySession?.tier === 'tiny'
      ? estimateDurationMin(todaySession.items, allExercises, todaySession.durationMin)
      : byTier.tiny.durationMin;
  const activePickName = activeTodaySession
    ? activeTodaySession.name
    : isComebackShortened
      ? byTier.minimum.name
      : plan.name;
  const workoutCheckIn =
    todayCheckIn && todayCheckIn.tier !== 'rest' ? todayCheckIn : null;
  const restCheckIn = todayCheckIn?.tier === 'rest' ? todayCheckIn : null;
  const isCheckedIn = workoutCheckIn !== null;
  const crewCheckedInCount = countCheckedInToday(crew, checkIns, simulatedCheckIns, today);
  const crewWeeklyDone = crew
    ? countCrewWorkoutsInDates({
        crew,
        checkIns,
        simulatedCheckIns,
        dates: currentWeekDates(today),
      })
    : 0;

  const streakPill = (
    <span
      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white/[0.04] px-3 text-caption font-bold text-cream"
      aria-label={`Current streak: ${streak.current} ${pluralize(streak.current, 'day')}`}
    >
      <Flame
        size={15}
        className={streak.current > 0 ? 'text-lime' : 'text-muted'}
        aria-hidden="true"
      />
      {/* Compact pill under 360px so the greeting keeps its space. */}
      <span className="min-[360px]:hidden">{streak.current}</span>
      <span className="hidden min-[360px]:inline">{streak.current} day streak</span>
    </span>
  );

  const handleRestToday = () => {
    logRest(today);
    setSheetOpen(false);
  };

  const handleTinyFromSheet = () => {
    setSheetOpen(false);
    navigate('/session/tiny');
  };

  const identityStatement = identityForDefault(profile.identityStatement);
  const identityLine = `You’re ${identityStatement}. That’s ${evidenceCount} ${pluralize(
    evidenceCount,
    'checkmark',
  )}.`;

  return (
    <div>
      <header className="mb-5 flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/profile"
            aria-label="Open Profile"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-lime/25 bg-lime/10 text-xl transition hover:border-lime/55 active:scale-95"
          >
            {profile.avatar}
          </Link>
          <div className="min-w-0">
            <p className="text-caption-sm font-bold leading-snug text-lime">
              {formatDefaultHeader(profile.identityStatement)}
            </p>
            <h1
              className={`mt-0.5 truncate text-cream ${
                isExpanded ? 'text-heading' : 'text-heading-sm'
              }`}
            >
              What&rsquo;s up, {profile.name}.
            </h1>
          </div>
        </div>
        {streakPill}
      </header>

      {comeback.comebackSecured && (
        <section
          className="animate-rise-in mb-4 flex items-start gap-3 rounded-card border border-lime/30 bg-lime/[0.08] p-[18px]"
          aria-labelledby="comeback-banner-heading"
        >
          <span
            aria-hidden="true"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-lime text-ink shadow-btn-lime"
          >
            <Flame size={20} />
          </span>
          <div className="min-w-0">
            <p className="eyebrow text-lime">Comeback secured</p>
            <h2 id="comeback-banner-heading" className="mt-1 text-heading-sm text-cream">
              Welcome back. No guilt. Pick up here.
            </h2>
            <p className="mt-1 text-caption text-muted">
              Never miss twice, chat. You just made the hardest rep look easy.
            </p>
          </div>
        </section>
      )}

      {comeback.comebackPending && (
        <section
          className="animate-rise-in mb-4 flex items-start gap-3 rounded-card border border-lime/30 bg-lime/[0.08] p-[18px]"
          aria-labelledby="never-miss-twice-heading"
        >
          <span
            aria-hidden="true"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-lime/30 bg-lime/10 text-lime"
          >
            <Shield size={20} />
          </span>
          <div className="min-w-0">
            <p className="eyebrow text-lime">Comeback mode</p>
            <h2 id="never-miss-twice-heading" className="mt-1 text-heading-sm text-cream">
              Never miss twice, chat.
            </h2>
            <p className="mt-1 text-caption text-muted">
              Yesterday slipped &mdash; no guilt. Today&rsquo;s pick is auto-shortened to the
              Minimum version ({comebackMin} min) so picking up here is easy.
            </p>
            {todaySession && todaySession.tier !== 'minimum' && (
              <p className="mt-1.5 text-caption-sm text-muted">
                Your saved {todaySession.name} stays ready for your next regular day. Today
                starts with Minimum.
              </p>
            )}
            {crew && graceLeft > 0 && (
              <Link
                to="/crew"
                className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-3.5 text-caption font-bold text-lime transition hover:bg-lime/15"
              >
                <Shield size={14} aria-hidden="true" />
                Or cover yesterday with a grace token ({graceLeft} left)
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>
      )}

      <div
        className={
          isExpanded
            ? 'grid grid-cols-[1.08fr_0.92fr] items-start gap-4'
            : 'space-y-4'
        }
      >
        <div className="space-y-4">
          <PixelBotCard />

          {workoutCheckIn ? (
            <section
              className="card relative overflow-hidden border-lime/25"
              aria-labelledby="today-heading"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-lime/[0.09] blur-2xl"
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <p className="eyebrow text-lime">
                    TODAY, {formatTime12h(profile.showUpTime)}
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-2.5 py-1 text-caption-sm font-bold text-lime">
                    <Check size={12} strokeWidth={3.2} aria-hidden="true" />
                    Checked in
                  </span>
                </div>

                <div className="mt-4 flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="animate-pop-in grid h-14 w-14 shrink-0 place-items-center rounded-[18px] bg-lime text-ink shadow-btn-lime"
                  >
                    <Check size={30} strokeWidth={3.2} />
                  </span>
                  <div className="min-w-0">
                    <h2 id="today-heading" className="text-heading-lg text-cream">
                      You showed up today.
                    </h2>
                    <p className="mt-1 text-caption font-semibold text-lime">
                      {TIER_LABEL[workoutCheckIn.tier]} session · {workoutCheckIn.durationMin} min
                      {workoutCheckIn.tier === 'tiny' ? ' · counts the same as Full' : ''}
                    </p>
                  </div>
                </div>

                {workoutCheckIn.exercisesDone && workoutCheckIn.exercisesDone.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {workoutCheckIn.exercisesDone.slice(0, 4).map((name) => (
                      <span
                        key={name}
                        className="rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-caption-sm font-semibold text-muted"
                      >
                        {name}
                      </span>
                    ))}
                    {workoutCheckIn.exercisesDone.length > 4 && (
                      <span className="rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-caption-sm font-semibold text-muted">
                        +{workoutCheckIn.exercisesDone.length - 4} more
                      </span>
                    )}
                  </div>
                )}

                {workoutCheckIn.notes && (
                  <p className="mt-3 rounded-[13px] border border-line bg-black/20 px-3.5 py-3 text-body text-cream">
                    &ldquo;{workoutCheckIn.notes}&rdquo;
                  </p>
                )}

                {workoutCheckIn.photoName && (
                  <p className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3 py-1.5 text-caption-sm font-semibold text-muted">
                    <Camera size={13} className="shrink-0 text-lime" aria-hidden="true" />
                    <span className="truncate">{workoutCheckIn.photoName}</span>
                  </p>
                )}

                <div className="mt-4 rounded-[14px] border border-lime/20 bg-lime/[0.06] p-3.5">
                  <p className="text-body font-bold text-cream">{identityLine}</p>
                  <p className="mt-1 text-caption text-muted">
                    Checkmark secured. No cap. Come back tomorrow to keep it going.
                  </p>
                </div>
              </div>
            </section>
          ) : restCheckIn ? (
            <section className="card" aria-labelledby="today-heading">
              <div className="flex items-center justify-between gap-3">
                <p className="eyebrow text-lime">
                  TODAY, {formatTime12h(profile.showUpTime)}
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-caption-sm font-bold text-muted">
                  <Moon size={12} aria-hidden="true" />
                  Rest day
                </span>
              </div>

              <div className="mt-4 flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-[18px] border border-line bg-white/[0.04] text-cream"
                >
                  <Moon size={26} />
                </span>
                <div className="min-w-0">
                  <h2 id="today-heading" className="text-heading-lg text-cream">
                    Rest is part of the plan.
                  </h2>
                  <p className="mt-1.5 text-body text-muted">
                    No guilt. We kept your spot. Your streak is napping, not dead.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-[14px] border border-line bg-black/20 p-3.5">
                <p className="text-caption font-semibold text-cream">
                  Rest day logged.{' '}
                  {streak.current > 0
                    ? `${streak.current} day streak protected.`
                    : 'No red X. No shame.'}
                </p>
                <p className="mt-0.5 text-caption-sm text-muted">
                  Rest days never add or break a streak. They just let it breathe.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate('/session/tiny')}
                className="btn-secondary mt-4"
              >
                <Sparkles size={15} className="text-lime" aria-hidden="true" />
                Actually, tiny version?
              </button>
              <p className="mt-2 text-center text-caption-sm text-muted">
                Changed your mind? A Tiny session swaps in for today&rsquo;s rest. Tiny counts the
                same as Full.
              </p>
            </section>
          ) : (
            <section
              className="card relative overflow-hidden"
              aria-labelledby="today-heading"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-lime/[0.07] blur-2xl"
              />
              <div className="relative">
                <p className="eyebrow text-lime">
                  TODAY, {formatTime12h(profile.showUpTime)}
                </p>

                <h2 id="today-heading" className="mt-3 text-heading-lg text-cream">
                  {activeTodaySession
                    ? `${activeCustomMin} minutes is enough.`
                    : `${byTier.minimum.durationMin} minutes is enough.`}
                </h2>
                <p className="mt-1.5 text-body text-muted">
                  {activeTodaySession
                    ? 'Your own plan is up today. Every tier counts the same.'
                    : `Full ${byTier.full.durationMin} · Minimum ${byTier.minimum.durationMin} · Tiny ${byTier.tiny.durationMin}`}
                </p>

                <div className="mt-4 flex items-center gap-2.5 rounded-[13px] border border-line bg-black/20 px-3 py-2">
                  <span
                    aria-hidden="true"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-lime/20 bg-lime/10 text-lime"
                  >
                    <Target size={15} />
                  </span>
                  <p className="min-w-0 flex-1 truncate text-caption font-semibold text-cream">
                    Today&rsquo;s pick:{' '}
                    <span className="text-lime">{activePickName}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setBuilderOpen(true)}
                    aria-label="Edit today's session"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-line bg-white/[0.04] text-muted transition hover:border-lime/35 hover:text-lime"
                  >
                    <Pencil size={14} aria-hidden="true" />
                  </button>
                </div>

                {activeTodaySession && (
                  <p className="mt-2 text-caption-sm text-muted" data-custom-plan-meta>
                    {TIER_LABEL[activeTodaySession.tier]} plan &middot;{' '}
                    {activeTodaySession.items.length}{' '}
                    {activeTodaySession.items.length === 1 ? 'exercise' : 'exercises'} &middot; ~
                    {activeCustomMin} min &middot;{' '}
                    {activeTodaySession.mode === 'timer' ? 'timer fast lane' : 'set checklist'}
                  </p>
                )}

                {isComebackShortened && (
                  <p className="mt-2.5 flex items-start gap-2 rounded-[13px] border border-lime/25 bg-lime/[0.07] px-3.5 py-2.5 text-caption font-semibold text-cream">
                    <Sparkles size={14} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
                    <span>
                      Comeback pick:{' '}
                      <span className="text-lime">Minimum {comebackMin} min</span> &mdash;
                      auto-shortened so the first step back is easy.
                    </span>
                  </p>
                )}

                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/session/${startTier}`)}
                    className="btn-primary"
                  >
                    <Play size={17} fill="currentColor" aria-hidden="true" />
                    {isComebackShortened ? `Start ${comebackMin}-min comeback` : 'Start'}
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate('/session/tiny')}
                      className="btn-secondary min-h-[48px] gap-1.5 whitespace-nowrap px-1.5 text-caption min-[360px]:px-2.5"
                    >
                      <Sparkles size={15} className="shrink-0 text-lime" aria-hidden="true" />
                      Tiny version
                    </button>
                    <button
                      type="button"
                      onClick={() => setSheetOpen(true)}
                      className="btn-secondary min-h-[48px] gap-1.5 whitespace-nowrap px-1.5 text-caption min-[360px]:px-2.5"
                    >
                      <Moon size={15} className="shrink-0 text-muted" aria-hidden="true" />
                      Not today
                    </button>
                  </div>
                  <p className="pt-1 text-center text-caption-sm text-muted">
                    Tiny counts the same as Full. Showing up is the whole win.
                  </p>
                </div>
              </div>
            </section>
          )}

          {crew && (
            <section className="card" aria-labelledby="crew-strip-heading">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="eyebrow">Crew · {crew.name}</p>
                  <h2 id="crew-strip-heading" className="mt-1.5 text-heading-sm text-cream">
                    {crewCheckedInCount} of {crew.members.length} checked in today.
                  </h2>
                </div>
                <Link
                  to="/crew"
                  aria-label="Open Crew"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-white/[0.04] text-cream transition hover:border-lime/30 hover:text-lime"
                >
                  <Users size={18} aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-3.5 flex items-center gap-2">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {crew.members.map((member) => {
                    const memberIn = member.isSelf
                      ? isCheckedIn
                      : (() => {
                          const sim = getSimulatedEntry(simulatedCheckIns, member.id, today);
                          return !!sim && sim.tier !== 'rest';
                        })();
                    return (
                      <span
                        key={member.id}
                        className={[
                          'grid h-8 w-8 place-items-center rounded-[10px] border text-[15px]',
                          memberIn
                            ? 'border-lime/40 bg-lime/10'
                            : 'border-line bg-white/[0.03]',
                        ].join(' ')}
                      >
                        {member.avatar}
                      </span>
                    );
                  })}
                </div>
                <span className="ml-auto whitespace-nowrap text-caption-sm font-semibold text-muted">
                  {isCheckedIn ? 'You pulled up.' : restCheckIn ? 'You’re resting.' : 'Your move.'}
                </span>
              </div>

              <Link
                to="/crew"
                className="mt-3.5 flex min-h-[44px] items-center gap-2.5 rounded-[13px] border border-line bg-black/20 px-3.5 py-2.5 transition hover:border-lime/30"
              >
                <Shield
                  size={15}
                  className={graceLeft > 0 ? 'shrink-0 text-lime' : 'shrink-0 text-muted'}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 text-caption-sm text-muted">
                  <span className="font-bold text-cream">Grace tokens:</span> {graceLeft} of{' '}
                  {crew.graceTokensTotal} left this week
                </span>
                <ChevronRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
              </Link>

              <p className="mt-2.5 text-caption-sm text-muted">
                {crewStatusLine({
                  checkedInToday: crewCheckedInCount,
                  totalMembers: crew.members.length,
                  weeklyDone: crewWeeklyDone,
                  weeklyGoal: crew.weeklyGoal,
                })}
              </p>
            </section>
          )}
        </div>

        <div className="space-y-4">
          <section className="card" aria-labelledby="evidence-heading">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow text-lime">Evidence locker</p>
              <span
                aria-hidden="true"
                className="grid h-9 w-9 place-items-center rounded-[12px] border border-lime/20 bg-lime/10 text-lime"
              >
                <CheckCircle2 size={17} />
              </span>
            </div>
            <h2 id="evidence-heading" className="mt-3 flex flex-wrap items-end gap-x-2">
              <span className="text-display-lg text-lime">{evidenceCount}</span>
              <span className="pb-1.5 text-body font-bold text-cream">
                {pluralize(evidenceCount, 'checkmark')} banked
              </span>
            </h2>
            <p className="mt-1 text-caption text-muted">
              That&rsquo;s {evidenceCount} {pluralize(evidenceCount, 'receipt')}. Full, Minimum and
              Tiny all count the same. Rest days never add one, but they never break your streak.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-[13px] border border-line bg-black/20 p-3">
                <p className="text-caption-sm text-muted">Current streak</p>
                <p className="mt-1 text-heading-sm text-cream">
                  {streak.current} {pluralize(streak.current, 'day')}
                </p>
              </div>
              <div className="rounded-[13px] border border-line bg-black/20 p-3">
                <p className="text-caption-sm text-muted">Longest streak</p>
                <p className="mt-1 text-heading-sm text-cream">
                  {streak.longest} {pluralize(streak.longest, 'day')}
                </p>
              </div>
            </div>
            <Link
              to="/recap"
              className="mt-3 flex min-h-[44px] items-center justify-between rounded-[12px] border border-line bg-black/20 px-3.5 text-caption font-bold text-cream transition hover:border-lime/30 hover:text-lime"
            >
              <span>View 7-day recap &amp; share card</span>
              <ChevronRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
            </Link>
          </section>

          <section className="card" aria-labelledby="rules-heading">
            <p className="eyebrow">House rules</p>
            <h2 id="rules-heading" className="mt-2 text-heading-sm text-cream">
              Showing up is the whole win.
            </h2>
            <ul className="mt-3 space-y-2.5">
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[8px] bg-lime/10 text-lime"
                >
                  <Check size={13} strokeWidth={3} />
                </span>
                <p className="text-caption text-muted">
                  <span className="font-bold text-cream">Tiny = Full.</span> Every tier earns the
                  same checkmark and protects your streak.
                </p>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[8px] bg-lime/10 text-lime"
                >
                  <Moon size={13} />
                </span>
                <p className="text-caption text-muted">
                  <span className="font-bold text-cream">Rest is valid.</span> No red X, no shame.
                  The streak naps, not dies.
                </p>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[8px] bg-lime/10 text-lime"
                >
                  <Target size={13} />
                </span>
                <p className="text-caption text-muted">
                  <span className="font-bold text-cream">No deciding.</span> Today&rsquo;s session
                  is already picked before you open the app. Train is optional if you feel like
                  swapping it.
                </p>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[8px] bg-lime/10 text-lime"
                >
                  <Shield size={13} />
                </span>
                <p className="text-caption text-muted">
                  <span className="font-bold text-cream">Never miss twice.</span> Miss a day? The
                  next pick auto-shortens, and your crew can cover a slip with a grace token.
                </p>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Not today. No guilt. We'll keep your spot."
        subtitle="Pick what feels honest. Both keep your streak alive — no red X, no shame."
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleRestToday}
            className="flex min-h-[68px] w-full items-center gap-3 rounded-[16px] border border-line bg-white/[0.03] px-4 py-3 text-left transition duration-150 hover:border-lime/30 hover:bg-white/[0.05] active:scale-[0.99]"
          >
            <span
              aria-hidden="true"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-line bg-black/25 text-cream"
            >
              <Moon size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body font-bold text-cream">Rest today</span>
              <span className="mt-0.5 block text-caption text-muted">
                Log a rest day. Streak stays safe, no guilt.
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleTinyFromSheet}
            className="flex min-h-[68px] w-full items-center gap-3 rounded-[16px] border border-lime/35 bg-lime/[0.08] px-4 py-3 text-left transition duration-150 hover:border-lime/50 hover:bg-lime/[0.12] active:scale-[0.99]"
          >
            <span
              aria-hidden="true"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-lime text-ink"
            >
              <Sparkles size={19} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body font-bold text-cream">
                Actually, tiny version?
              </span>
              <span className="mt-0.5 block text-caption text-muted">
                {tinyMin} minutes. Same checkmark. Same streak.
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-lime" aria-hidden="true" />
          </button>
        </div>
      </BottomSheet>

      {builderOpen && (
        <SessionBuilderSheet
          open={builderOpen}
          onClose={() => setBuilderOpen(false)}
          initialSession={todaySession}
          onSaved={(saved) =>
            showToast("Saved as today's plan.", `${saved.name} · ${TIER_LABEL[saved.tier]}`)
          }
          onTemplateSaved={(tplName) => showToast('Template saved.', tplName)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

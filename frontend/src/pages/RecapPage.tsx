import { useEffect, useState } from 'react';
import { Check, ChevronRight, Flame, Moon, Share2, Shield, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { PixelBot } from '../components/PixelBot';
import { PreviewBadge } from '../components/PreviewBadge';
import { ScreenHeader } from '../components/ScreenHeader';
import { useBotMood } from '../hooks/useBotMood';
import { useShellLayout } from '../hooks/useShellLayout';
import { useTodayKey } from '../hooks/useTodayKey';
import { BOT_LABELS } from '../lib/botMoods';
import { getComebackStatus, resolveStartedOn } from '../lib/comeback';
import {
  countCrewWorkoutsInDates,
  rollingSevenDates,
  selfMember,
} from '../lib/crew';
import { formatDateRange } from '../lib/date';
import { identityForDefault } from '../lib/defaults';
import { graceRemaining, graceUsesInWeek } from '../lib/grace';
import {
  buildRecapWeek,
  countRecapChecks,
  recapCardLines,
  recapHeadline,
  type RecapDayState,
} from '../lib/recap';
import {
  isNativeShareAvailable,
  shareRecapCard,
  type ShareCardData,
} from '../lib/shareCard';
import { pluralize } from '../lib/streak';
import { getLiveStats, useAppStore } from '../store/appStore';

function dayCellClass(state: RecapDayState): string {
  switch (state) {
    case 'check':
      return 'border-lime bg-lime text-ink shadow-[0_0_20px_-6px_rgba(183,255,0,0.55)]';
    case 'grace':
      return 'border-lime/30 bg-lime/10 text-lime';
    case 'rest':
      return 'border-line bg-white/[0.04] text-muted';
    case 'hollow':
      return 'border-dashed border-white/20 bg-white/[0.02]';
  }
}

function dayBarClass(state: RecapDayState): string {
  switch (state) {
    case 'check':
      return 'bg-lime';
    case 'grace':
      return 'border border-lime/60 bg-lime/20';
    case 'rest':
      return 'bg-white/20';
    case 'hollow':
      return 'border border-dashed border-white/25';
  }
}

type RecapBanner = {
  icon: 'flame' | 'shield' | 'sparkles';
  title: string;
  body: string;
  cta: { to: string; label: string } | null;
};

export function RecapPage() {
  const isExpanded = useShellLayout() === 'expanded';
  const today = useTodayKey();
  const profile = useAppStore((state) => state.profile);
  const crew = useAppStore((state) => state.crew);
  const checkIns = useAppStore((state) => state.checkIns);
  const graceUses = useAppStore((state) => state.graceUses);
  const simulatedCheckIns = useAppStore((state) => state.simulatedCheckIns);
  const ensureSimulatedCrew = useAppStore((state) => state.ensureSimulatedCrew);
  const [sharing, setSharing] = useState(false);
  const [shareStatus, setShareStatus] = useState('');

  useEffect(() => {
    if (crew) ensureSimulatedCrew(today);
  }, [crew, today, ensureSimulatedCrew]);

  if (!profile) return null;

  const selfId = selfMember(crew)?.id;
  const { streak } = getLiveStats(checkIns, today, { graceUses, selfMemberId: selfId });
  const weekDays = buildRecapWeek({ checkIns, graceUses, selfMemberId: selfId, today });
  const weekCount = countRecapChecks(weekDays);
  const startedOn = resolveStartedOn(profile.startedOn, checkIns, today);
  const comeback = getComebackStatus({
    checkIns,
    graceUses,
    selfMemberId: selfId,
    startedOn,
    today,
  });
  const usedThisWeek = graceUsesInWeek(graceUses, today);
  const graceTotal = crew?.graceTokensTotal ?? 0;
  const graceLeft = crew ? graceRemaining(crew, graceUses, today) : 0;
  const { mood: botMood } = useBotMood();

  // Live rolling 7-day crew total (your real check-ins + demo squadmates).
  const crewTotal = crew
    ? countCrewWorkoutsInDates({
        crew,
        checkIns,
        simulatedCheckIns,
        dates: rollingSevenDates(today),
      })
    : weekCount;
  const headlineLines = recapCardLines(weekCount);
  const rangeLabel = formatDateRange(weekDays[0].date, weekDays[6].date);

  const identityStatement = identityForDefault(profile.identityStatement);
  const shareData: ShareCardData = {
    name: profile.name,
    identityStatement,
    startDate: weekDays[0].date,
    endDate: weekDays[6].date,
    weekCount,
    crewTotal,
    streakCurrent: streak.current,
    headlineLines,
    days: weekDays,
  };

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    setShareStatus('Preparing your card…');
    const outcome = await shareRecapCard(shareData);
    setSharing(false);
    setShareStatus(outcome.message);
  };

  let banner: RecapBanner;
  if (comeback.comebackPending) {
    banner = {
      icon: 'flame',
      title: 'Never miss twice, chat.',
      body: 'Yesterday slipped — no guilt. Today’s session is auto-shortened to Minimum so you can pick up here.',
      cta: { to: '/session/minimum', label: 'Start the comeback' },
    };
  } else if (comeback.comebackSecured) {
    banner = {
      icon: 'flame',
      title: 'Welcome back. No guilt. Pick up here.',
      body: 'Never miss twice, chat. Comeback secured today — that’s a certified W.',
      cta: null,
    };
  } else if (usedThisWeek.length > 0) {
    banner = {
      icon: 'shield',
      title: 'Plot armor activated.',
      body: `Your crew covered ${usedThisWeek.length} missed ${pluralize(usedThisWeek.length, 'day')} with grace this week. Streak safe, no cap.`,
      cta: null,
    };
  } else {
    banner = {
      icon: 'sparkles',
      title: 'Every rep moves you forward.',
      body: 'Receipts, not metrics. Keep collecting checkmarks — Tiny counts the same as Full.',
      cta: null,
    };
  }
  const BannerIcon = banner.icon === 'flame' ? Flame : banner.icon === 'shield' ? Shield : Sparkles;

  const shareHint = isNativeShareAvailable()
    ? 'Opens your share sheet with a ready-to-post recap card.'
    : 'Downloads a ready-to-post 1080×1350 recap card.';

  return (
    <div>
      <ScreenHeader
        eyebrow="Receipts"
        title="Recap"
        subtitle="Evidence you showed up — never a performance review. Live numbers, the last 7 days, and a receipt you can share."
      />

      <div
        className={
          isExpanded
            ? 'grid grid-cols-[1.05fr_0.95fr] items-start gap-4'
            : 'space-y-4'
        }
      >
        <div className="space-y-4">
          <section className="card" aria-labelledby="recap-numbers-heading">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow text-lime">Last 7 days · {rangeLabel}</p>
              <PreviewBadge label="Live" />
            </div>
            <div className="mt-2 flex items-start justify-between gap-3" data-recap-bot>
              <div className="min-w-0">
                <h2 id="recap-numbers-heading" className="text-heading-lg text-cream">
                  {recapHeadline(weekCount)}
                </h2>
                <span
                  data-bot-label
                  className="mt-2.5 inline-flex items-center whitespace-nowrap rounded-full border border-lime/25 bg-lime/[0.08] px-2.5 py-1 text-caption-sm font-bold uppercase leading-none tracking-[0.08em] text-lime"
                >
                  {BOT_LABELS[botMood]}
                </span>
              </div>
              <span className="grid h-[64px] w-[64px] shrink-0 place-items-center rounded-[18px] border border-line bg-black/25">
                <PixelBot mood={botMood} size="sm" />
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[14px] border border-lime/20 bg-lime/[0.06] p-4">
                <p className="text-caption-sm font-bold uppercase tracking-[0.12em] text-lime">
                  You
                </p>
                <p className="mt-1 text-display-lg text-lime">{weekCount}</p>
                <p className="mt-1 text-body font-bold text-cream">
                  {pluralize(weekCount, 'time')} you showed up
                </p>
                <p className="mt-0.5 text-caption-sm text-muted">
                  That&rsquo;s {weekCount} {pluralize(weekCount, 'receipt')}.
                </p>
              </div>
              <div className="rounded-[14px] border border-line bg-black/20 p-4">
                <p className="text-caption-sm font-bold uppercase tracking-[0.12em] text-muted">
                  Crew
                </p>
                <p className="mt-1 text-display-lg text-cream">{crewTotal}</p>
                <p className="mt-1 text-body font-bold text-cream">crew total</p>
                <p className="mt-0.5 text-caption-sm text-muted">
                  {crewTotal > 0 ? 'Certified W.' : 'Waiting on the first W.'}
                </p>
              </div>
            </div>

            <p className="mt-3 text-caption-sm text-muted">
              {crew
                ? `Crew total counts all check-ins across ${crew.name} in the last 7 days (includes demo squadmates).`
                : 'Showing your personal receipts from the last 7 days.'}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/25 bg-lime/10 px-3 py-1.5 text-caption-sm font-bold text-lime">
                <Flame size={13} aria-hidden="true" />
                {streak.current} {pluralize(streak.current, 'day')} streak
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3 py-1.5 text-caption-sm font-bold text-muted">
                <Shield size={13} aria-hidden="true" />
                {usedThisWeek.length} of {graceTotal} grace used this week
                {graceLeft > 0 ? ` · ${graceLeft} left` : ''}
              </span>
            </div>
          </section>

          <section className="card" aria-labelledby="recap-week-heading">
            <p className="eyebrow">Last 7 days</p>
            <h2 id="recap-week-heading" className="mt-2 text-heading text-cream">
              Receipts, not metrics.
            </h2>

            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {weekDays.map((day) => (
                <div key={day.date} className="flex flex-col items-center gap-1.5">
                  <span className="text-caption-sm font-bold text-muted" aria-hidden="true">
                    {day.weekday}
                  </span>
                  <span
                    role="img"
                    aria-label={day.label}
                    className={[
                      'grid h-12 w-full place-items-center rounded-[13px] border',
                      dayCellClass(day.state),
                      day.isToday ? 'ring-1 ring-lime/40' : '',
                    ].join(' ')}
                  >
                    {day.state === 'check' && (
                      <Check size={18} strokeWidth={3} aria-hidden="true" />
                    )}
                    {day.state === 'grace' && <Shield size={17} aria-hidden="true" />}
                    {day.state === 'rest' && <Moon size={16} aria-hidden="true" />}
                    {day.state === 'hollow' && (
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white/25" />
                    )}
                  </span>
                  <span
                    className={`text-[11px] font-bold ${day.isToday ? 'text-lime' : 'text-muted'}`}
                    aria-hidden="true"
                  >
                    {day.dayNum}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3.5 text-caption-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[4px] bg-lime" />
                Checkmark
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[4px] border border-dashed border-white/30"
                />
                Open
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-[4px] bg-lime/30 ring-1 ring-lime/60"
                />
                Grace
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[4px] bg-white/20" />
                Rest
              </span>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section
            className="card overflow-hidden p-0"
            aria-label="Shareable recap card preview"
          >
            <div className="relative overflow-hidden bg-card-gradient p-[18px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-lime/10 blur-2xl"
              />
              <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <BrandMark />
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3 py-1.5 text-caption-sm font-bold text-cream">
                    <span aria-hidden="true">{profile.avatar}</span>
                    <span className="truncate">{profile.name}</span>
                  </span>
                </div>
                <p className="mt-6 text-caption-sm font-bold uppercase tracking-[0.16em] text-lime">
                  Weekly receipt · {rangeLabel}
                </p>
                <p className="mt-2 text-display text-cream">
                  {headlineLines[0]}
                  <br />
                  {headlineLines[1]}
                </p>
                <p className="mt-2 text-caption text-muted">{identityStatement}</p>
                <div className="mt-4 flex gap-1.5" aria-hidden="true">
                  {weekDays.map((day) => (
                    <span
                      key={day.date}
                      className={`h-2 flex-1 rounded-full ${dayBarClass(day.state)}`}
                    />
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4">
                  <div>
                    <p className="text-heading-sm text-lime">{weekCount}</p>
                    <p className="text-caption-sm text-muted">
                      {pluralize(weekCount, 'receipt')}
                    </p>
                  </div>
                  <div>
                    <p className="text-heading-sm text-cream">{streak.current}</p>
                    <p className="text-caption-sm text-muted">
                      {pluralize(streak.current, 'day')} streak
                    </p>
                  </div>
                  <div>
                    <p className="text-heading-sm text-cream">{crewTotal}</p>
                    <p className="text-caption-sm text-muted">crew total</p>
                  </div>
                </div>
                <p className="mt-4 text-caption font-medium text-muted">
                  Every rep moves you forward.
                </p>
              </div>
            </div>

            <div className="border-t border-line p-[18px]">
              <button
                type="button"
                onClick={handleShare}
                disabled={sharing}
                aria-busy={sharing}
                className="btn-primary"
              >
                <Share2 size={17} aria-hidden="true" />
                {sharing ? 'Preparing card…' : 'Share'}
              </button>
              <p
                role="status"
                aria-live="polite"
                className="mt-2 min-h-[1.4em] text-center text-caption-sm text-muted"
              >
                {shareStatus || shareHint}
              </p>
            </div>
          </section>

          <div className="flex items-start gap-3 rounded-card border border-lime/20 bg-lime/[0.06] p-[18px]">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-lime/10 text-lime"
            >
              <BannerIcon size={19} />
            </span>
            <div className="min-w-0">
              <p className="text-body font-bold text-cream">{banner.title}</p>
              <p className="mt-0.5 text-caption text-muted">{banner.body}</p>
              {banner.cta && (
                <Link to={banner.cta.to} className="btn-pill mt-3 min-h-[44px]">
                  {banner.cta.label}
                  <ChevronRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

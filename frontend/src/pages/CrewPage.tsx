import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronRight,
  Copy,
  Flame,
  MessageSquare,
  Plus,
  Share2,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BottomSheet } from '../components/BottomSheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { Toast, type ToastData } from '../components/Toast';
import { useShellLayout } from '../hooks/useShellLayout';
import { useTodayKey } from '../hooks/useTodayKey';
import { resolveStartedOn } from '../lib/comeback';
import {
  countCheckedInToday,
  countCrewWorkoutsInDates,
  currentWeekDates,
  DEFAULT_CREW_NAME,
  DEFAULT_WEEKLY_GOAL,
  getSimulatedEntry,
  normalizeCrewCode,
  rollingSevenDates,
  WEEKLY_GOAL_PRESETS,
} from '../lib/crew';
import { addDaysKey, formatShortDay, formatTime12h } from '../lib/date';
import { graceUsesInWeek, memberMissedDates } from '../lib/grace';
import {
  crewStatusLine,
  effectiveNudgeMode,
  formatHypeRemaining,
  isHypeModeActive,
  nudgeModeLabel,
} from '../lib/roastCopy';
import { getCheckInForDate, pluralize } from '../lib/streak';
import { TIER_LABEL, type CrewMember } from '../lib/types';
import { useAppStore } from '../store/appStore';

type MemberRow = {
  member: CrewMember;
  detail: string;
  label: string;
  badge: string;
  accent: boolean;
  canNudge: boolean;
  latestMiss: string | null;
  missedCount: number;
};

const SPEND_ERROR_COPY: Record<string, string> = {
  'no-tokens': 'All grace tokens are used this week. They refill Monday.',
  'not-eligible': 'That day can no longer be covered with grace.',
  'already-covered': 'That day is already covered.',
  'already-checked-in': 'That day already has a check-in.',
  'no-crew': 'Join a crew first.',
  'no-member': 'That crewmate is no longer on the board.',
};

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback.
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CrewPage() {
  const isExpanded = useShellLayout() === 'expanded';
  const today = useTodayKey();
  const profile = useAppStore((state) => state.profile);
  const crew = useAppStore((state) => state.crew);
  const checkIns = useAppStore((state) => state.checkIns);
  const graceUses = useAppStore((state) => state.graceUses);
  const simulatedCheckIns = useAppStore((state) => state.simulatedCheckIns);
  const crewNudges = useAppStore((state) => state.crewNudges);
  const activeMemberId = useAppStore((state) => state.activeMemberId);
  const spendGraceToken = useAppStore((state) => state.spendGraceToken);
  const setRoastMode = useAppStore((state) => state.setRoastMode);
  const sendCrewNudge = useAppStore((state) => state.sendCrewNudge);
  const ensureSimulatedCrew = useAppStore((state) => state.ensureSimulatedCrew);
  const simulateNextMemberCheckIn = useAppStore((state) => state.simulateNextMemberCheckIn);
  const createCrew = useAppStore((state) => state.createCrew);
  const joinCrewByCode = useAppStore((state) => state.joinCrewByCode);

  const [toast, setToast] = useState<ToastData | null>(null);
  const [copied, setCopied] = useState(false);
  const [crewSheetOpen, setCrewSheetOpen] = useState(false);
  const [newCrewName, setNewCrewName] = useState(DEFAULT_CREW_NAME);
  const [newCrewGoal, setNewCrewGoal] = useState<number>(DEFAULT_WEEKLY_GOAL);
  const [joinCode, setJoinCode] = useState('');
  const toastIdRef = useRef(0);

  useEffect(() => {
    if (crew) ensureSimulatedCrew(today);
  }, [crew, today, ensureSimulatedCrew]);

  if (!profile) return null;

  const showToast = (title: string, body?: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, title, body });
  };

  const handleCreateCrewSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const created = createCrew(newCrewName, newCrewGoal);
    if (created) {
      setCrewSheetOpen(false);
      setNewCrewName(DEFAULT_CREW_NAME);
      setNewCrewGoal(DEFAULT_WEEKLY_GOAL);
      showToast('Crew assembled.', `${created.name} · Code ${created.code}`);
    }
  };

  const handleJoinSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = normalizeCrewCode(joinCode);
    if (normalized.length < 4) {
      showToast('Check the code.', 'Enter at least 4 characters (like SHOWUP-AB12).');
      return;
    }
    const joined = joinCrewByCode(normalized);
    if (joined) {
      setCrewSheetOpen(false);
      setJoinCode('');
      showToast('Joined crew (demo).', `${joined.name} · Code ${joined.code}`);
    }
  };

  // Empty state when user left their crew.
  if (!crew) {
    return (
      <div>
        <ScreenHeader
          eyebrow="The squad"
          title="Crew"
          subtitle="Start a fresh squad of 3–5 friends or join one with a code. Simulated squadmates join automatically in demo mode."
        />

        <div className={isExpanded ? 'grid grid-cols-2 items-start gap-4' : 'space-y-4'}>
          <section className="card" aria-labelledby="create-crew-heading">
            <p className="eyebrow text-lime">Create a crew</p>
            <h2 id="create-crew-heading" className="mt-2 text-heading-lg text-cream">
              Assemble the squad.
            </h2>
            <form onSubmit={handleCreateCrewSubmit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="crew-name-input"
                  className="mb-1.5 block text-caption font-bold text-muted"
                >
                  Crew name
                </label>
                <input
                  id="crew-name-input"
                  className="input"
                  value={newCrewName}
                  onChange={(e) => setNewCrewName(e.target.value)}
                  placeholder="Day Ones"
                  maxLength={28}
                />
              </div>
              <div>
                <span className="mb-1.5 block text-caption font-bold text-muted">
                  Shared weekly goal
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {WEEKLY_GOAL_PRESETS.map((goal) => {
                    const active = newCrewGoal === goal;
                    return (
                      <button
                        key={goal}
                        type="button"
                        onClick={() => setNewCrewGoal(goal)}
                        aria-pressed={active}
                        className={[
                          'min-h-[44px] rounded-[13px] border text-caption font-bold transition',
                          active
                            ? 'border-lime bg-lime text-ink shadow-btn-lime'
                            : 'border-line bg-white/[0.04] text-cream hover:border-lime/30',
                        ].join(' ')}
                      >
                        {goal} / wk
                      </button>
                    );
                  })}
                </div>
              </div>
              <button type="submit" className="btn-primary">
                <Users size={17} aria-hidden="true" />
                Create crew
              </button>
            </form>
          </section>

          <section className="card" aria-labelledby="join-crew-heading">
            <p className="eyebrow">Have a code?</p>
            <h2 id="join-crew-heading" className="mt-2 text-heading-lg text-cream">
              Join a crew.
            </h2>
            <p className="mt-1.5 text-caption text-muted">
              Local-first demo: joining with any code spins up a demo squad with that invite code.
            </p>
            <form onSubmit={handleJoinSubmit} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="join-code-input"
                  className="mb-1.5 block text-caption font-bold text-muted"
                >
                  Invite code
                </label>
                <input
                  id="join-code-input"
                  className="input font-mono uppercase tracking-[0.12em]"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="SHOWUP-AB12"
                  maxLength={14}
                />
              </div>
              <button type="submit" className="btn-secondary">
                Join with code
              </button>
            </form>
          </section>
        </div>

        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  const yesterday = addDaysKey(today, -1);
  const startedOn = resolveStartedOn(profile.startedOn, checkIns, today);
  const usedThisWeek = graceUsesInWeek(graceUses, today);
  const graceLeft = Math.max(0, crew.graceTokensTotal - usedThisWeek.length);

  const todayEntry = getCheckInForDate(checkIns, today);
  const workoutCheckIn = todayEntry && todayEntry.tier !== 'rest' ? todayEntry : null;
  const restCheckIn = todayEntry?.tier === 'rest' ? todayEntry : null;

  const weekDates = currentWeekDates(today);
  const weeklyDone = countCrewWorkoutsInDates({
    crew,
    checkIns,
    simulatedCheckIns,
    dates: weekDates,
  });
  const weeklyPct = Math.min(100, Math.round((weeklyDone / Math.max(1, crew.weeklyGoal)) * 100));
  const sevenDayTotal = countCrewWorkoutsInDates({
    crew,
    checkIns,
    simulatedCheckIns,
    dates: rollingSevenDates(today),
  });
  const checkedInCount = countCheckedInToday(crew, checkIns, simulatedCheckIns, today);

  const hypeActive = isHypeModeActive(profile.hypeUntil);
  const activeMode = effectiveNudgeMode(profile.roastMode, profile.hypeUntil);
  const hypeLeft = formatHypeRemaining(profile.hypeUntil);

  const statusText = crewStatusLine({
    checkedInToday: checkedInCount,
    totalMembers: crew.members.length,
    weeklyDone,
    weeklyGoal: crew.weeklyGoal,
  });

  const dateWord = (date: string) => (date === yesterday ? 'yesterday' : formatShortDay(date));

  const rows: MemberRow[] = crew.members.map((member) => {
    const coveredDates = usedThisWeek
      .filter((use) => use.memberId === member.id)
      .map((use) => use.date)
      .sort();
    const coveredText =
      coveredDates.length > 0
        ? ` · 🛡️ ${coveredDates.map((date) => `${formatShortDay(date)} covered`).join(', ')}`
        : '';
    const missed = memberMissedDates({
      memberId: member.id,
      isSelf: !!member.isSelf,
      today,
      checkIns,
      graceUses,
      startedOn,
      simulatedCheckIns,
    });
    const base = {
      member,
      latestMiss: missed[0] ?? null,
      missedCount: missed.length,
    };

    if (!member.isSelf) {
      const sim = getSimulatedEntry(simulatedCheckIns, member.id, today);
      if (sim && sim.tier !== 'rest') {
        return {
          ...base,
          detail: `${TIER_LABEL[sim.tier]} session · ${formatTime12h(sim.time)}${coveredText}`,
          label: TIER_LABEL[sim.tier],
          badge: '✅',
          accent: true,
          canNudge: false,
        };
      }
      if (sim?.tier === 'rest') {
        return {
          ...base,
          detail: `Rest day · ${formatTime12h(sim.time)}${coveredText}`,
          label: 'Rest',
          badge: '😴',
          accent: false,
          canNudge: false,
        };
      }
      return {
        ...base,
        detail: `Demo squadmate · not yet today${coveredText}`,
        label: 'Not yet',
        badge: '⏳',
        accent: false,
        canNudge: true,
      };
    }

    if (workoutCheckIn) {
      return {
        ...base,
        detail: `${TIER_LABEL[workoutCheckIn.tier]} session · ${workoutCheckIn.durationMin} min${coveredText}`,
        label: TIER_LABEL[workoutCheckIn.tier],
        badge: '✅',
        accent: true,
        canNudge: false,
      };
    }
    if (restCheckIn) {
      return {
        ...base,
        detail: `Rest day · streak safe${coveredText}`,
        label: 'Rest',
        badge: '😴',
        accent: false,
        canNudge: false,
      };
    }
    return {
      ...base,
      detail: `${formatTime12h(profile.showUpTime)} slot · not yet${coveredText}`,
      label: 'Not yet',
      badge: '⏳',
      accent: false,
      canNudge: false,
    };
  });

  const canSimulateNext = crew.members.some(
    (member) => member.simulated && !getSimulatedEntry(simulatedCheckIns, member.id, today),
  );
  const actingAsMember = activeMemberId
    ? crew.members.find((m) => m.id === activeMemberId)
    : undefined;

  const handleCover = (member: CrewMember, date: string) => {
    const result = spendGraceToken(member.id, date);
    if (!result.ok) {
      showToast('Grace not applied.', SPEND_ERROR_COPY[result.reason] ?? 'Try again.');
      return;
    }
    if (member.isSelf) {
      const latest = useAppStore.getState();
      const nextStreak = latest.streak.current;
      const remaining = memberMissedDates({
        memberId: member.id,
        isSelf: true,
        today,
        checkIns: latest.checkIns,
        graceUses: latest.graceUses,
        startedOn,
      }).length;
      if (nextStreak > 0) {
        showToast(
          'Plot armor activated.',
          `Streak saved, no cap. ${nextStreak} ${pluralize(nextStreak, 'day')} protected.`,
        );
      } else if (remaining > 0) {
        showToast(
          'Plot armor activated.',
          'Day covered. One more miss is still open this week — cover it to reconnect the run.',
        );
      } else {
        showToast('Plot armor activated.', 'Day covered. Your next check-in starts the run fresh.');
      }
    } else {
      showToast('Plot armor activated.', `Your crew covered ${member.name}. That’s love.`);
    }
  };

  const handleNudge = (member: CrewMember) => {
    const result = sendCrewNudge(member.id, today);
    if (!result) return;
    showToast(result.headline, result.body);
  };

  const handleToggleRoast = () => {
    const next = !profile.roastMode;
    setRoastMode(next);
    if (hypeActive && next) {
      showToast(
        'Roast Mode saved.',
        `Hype copy stays active for ${hypeLeft} after your break.`,
      );
    } else {
      showToast(
        next ? 'Roast Mode on.' : 'Roast Mode off.',
        next
          ? 'Crew nudges switched to friendly roasts. Pixel Bot stays supportive.'
          : 'Back to supportive crew nudges.',
      );
    }
  };

  const handleCopyInvite = async () => {
    const ok = await copyText(crew.code);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      showToast('Invite code copied.', crew.code);
    } else {
      showToast('Copy manually.', crew.code);
    }
  };

  const handleShareInvite = async () => {
    const text = `Join my Showed Up crew "${crew.name}" with code ${crew.code}. Every rep moves you forward.`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `Join ${crew.name} on Showed Up`, text });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return;
      }
    }
    const ok = await copyText(text);
    showToast(ok ? 'Invite copied.' : 'Share code manually.', ok ? text : crew.code);
  };

  const handleSimulateNext = () => {
    const added = simulateNextMemberCheckIn(today);
    if (!added) {
      showToast('Whole squad is in.', 'Everyone simulated already checked in today.');
      return;
    }
    const member = crew.members.find((m) => m.id === added.memberId);
    showToast(
      `${member?.name ?? 'Squadmate'} checked in (demo).`,
      `${TIER_LABEL[added.tier]} session at ${formatTime12h(added.time)}. Crew goal updated.`,
    );
  };

  return (
    <div>
      <ScreenHeader
        eyebrow="The squad"
        title="Crew"
        subtitle={`${crew.name} · ${crew.members.length} members. Small crew, real witnesses — demo squadmates check in daily so you can test the loop.`}
      />

      {actingAsMember && !actingAsMember.isSelf && (
        <div
          className="mb-4 flex items-center justify-between gap-3 rounded-card border border-lime/30 bg-lime/[0.08] px-4 py-3"
          role="status"
        >
          <p className="text-caption font-semibold text-cream">
            Dev view: sending nudges as{' '}
            <span className="font-bold text-lime">
              {actingAsMember.avatar} {actingAsMember.name}
            </span>
          </p>
          <Link to="/profile" className="text-caption-sm font-bold text-lime underline">
            Switch back
          </Link>
        </div>
      )}

      <div
        className={
          isExpanded
            ? 'grid grid-cols-[0.95fr_1.05fr] items-start gap-4'
            : 'space-y-4'
        }
      >
        <div className="space-y-4">
          <section className="card" aria-labelledby="crew-goal-heading">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow text-lime">Shared weekly goal</p>
                <h2 id="crew-goal-heading" className="mt-2 text-heading-lg text-cream">
                  {statusText}
                </h2>
              </div>
              <span className="shrink-0 rounded-full border border-lime/25 bg-lime/10 px-2.5 py-1 text-caption-sm font-bold text-lime">
                {weeklyPct}%
              </span>
            </div>

            <div
              className="mt-4 h-3 overflow-hidden rounded-full bg-white/[0.07]"
              role="progressbar"
              aria-valuenow={Math.min(weeklyDone, crew.weeklyGoal)}
              aria-valuemin={0}
              aria-valuemax={crew.weeklyGoal}
              aria-label={`Crew weekly goal: ${weeklyDone} of ${crew.weeklyGoal} check-ins`}
            >
              <div
                className="h-full rounded-full bg-lime transition-[width] duration-300"
                style={{ width: `${weeklyPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-caption-sm text-muted">
              <span>
                <span className="font-bold text-cream">{weeklyDone}</span> of {crew.weeklyGoal}{' '}
                sessions this week
              </span>
              <span>Demo data included</span>
            </div>
            <p className="mt-2 text-caption-sm text-muted">
              Every Full, Minimum or Tiny check-in fills the same shared bar. No leaderboards.
            </p>
          </section>

          <section className="card" aria-labelledby="grace-heading">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow text-lime">Grace tokens</p>
                <h2 id="grace-heading" className="mt-2 text-heading-lg text-cream">
                  Plot armor for your streak.
                </h2>
              </div>
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] border border-lime/25 bg-lime/10 text-lime"
              >
                <Shield size={19} />
              </span>
            </div>

            <p className="mt-2 text-body text-muted">
              Two crew-funded saves every week. Spend one to cover a missed day and keep a run
              alive. One token per covered day.
            </p>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-[14px] border border-line bg-black/20 p-3.5">
              <div
                className="flex shrink-0 gap-1.5"
                role="img"
                aria-label={`${graceLeft} of ${crew.graceTokensTotal} grace tokens left this week`}
              >
                {Array.from({ length: crew.graceTokensTotal }).map((_, index) => {
                  const available = index < graceLeft;
                  return (
                    <span
                      key={index}
                      className={[
                        'grid h-11 w-11 place-items-center rounded-[13px] border',
                        available
                          ? 'border-lime/40 bg-lime/15 text-lime'
                          : 'border-dashed border-line bg-black/20 text-muted/50',
                      ].join(' ')}
                    >
                      <Shield size={19} aria-hidden="true" />
                    </span>
                  );
                })}
              </div>
              <div className="text-right">
                <p className="text-body font-bold text-cream">
                  {graceLeft} of {crew.graceTokensTotal} left this week
                </p>
                <p className="mt-0.5 text-caption-sm text-muted">Resets every Monday</p>
              </div>
            </div>

            {usedThisWeek.length > 0 ? (
              <div className="mt-3.5">
                <p className="text-caption-sm font-bold uppercase tracking-[0.12em] text-muted">
                  Covered this week
                </p>
                <ul className="mt-2 space-y-1.5">
                  {usedThisWeek.map((use) => {
                    const member = crew.members.find((item) => item.id === use.memberId);
                    return (
                      <li
                        key={use.id}
                        className="flex items-center gap-2 rounded-[12px] border border-lime/20 bg-lime/[0.06] px-3 py-2 text-caption font-semibold text-cream"
                      >
                        <Shield size={14} className="shrink-0 text-lime" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate">
                          {member?.name ?? 'Crewmate'} · {dateWord(use.date)} covered
                        </span>
                        <span className="shrink-0 text-caption-sm font-bold text-lime">
                          🛡️ Grace
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <p className="mt-3.5 text-caption text-muted">
                No grace spent this week yet. If someone misses, cover their day from the squad
                board.
              </p>
            )}

            {graceLeft === 0 && (
              <p className="mt-3 flex items-start gap-2 rounded-[13px] border border-line bg-black/20 px-3.5 py-2.5 text-caption font-semibold text-cream">
                <Shield size={14} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                All {crew.graceTokensTotal} grace tokens are used this week. They refill Monday.
              </p>
            )}
          </section>

          <Link
            to="/recap"
            className="card flex items-center justify-between gap-3 transition hover:border-lime/30"
          >
            <div className="min-w-0">
              <p className="eyebrow">Crew recap · 7 days</p>
              <p className="mt-1.5 text-heading-sm text-cream">
                Crew showed up {sevenDayTotal}. Certified W.
              </p>
              <p className="mt-0.5 text-caption-sm text-muted">
                Open Recap for the 7-day grid and shareable card.
              </p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-lime" aria-hidden="true" />
          </Link>

          <section className="card" aria-labelledby="invite-heading">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p id="invite-heading" className="eyebrow">
                  Crew invite code
                </p>
                <p className="mt-2 truncate font-mono text-heading-sm tracking-[0.14em] text-cream">
                  {crew.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCrewSheetOpen(true)}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption-sm font-bold text-muted transition hover:border-lime/30 hover:text-cream"
              >
                <Plus size={14} aria-hidden="true" />
                New crew
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="btn-secondary min-h-[46px] gap-1.5 px-3 text-caption"
              >
                {copied ? (
                  <Check size={15} className="text-lime" aria-hidden="true" />
                ) : (
                  <Copy size={15} className="text-lime" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy code'}
              </button>
              <button
                type="button"
                onClick={handleShareInvite}
                className="btn-pill min-h-[46px] px-3 text-caption"
              >
                <Share2 size={15} aria-hidden="true" />
                Share invite
              </button>
            </div>
            <p className="mt-2.5 text-caption-sm text-muted">
              Local-first demo: share your code or spin up a fresh crew anytime. Personal streak
              stays intact.
            </p>
          </section>
        </div>

        <div className="space-y-4">
          <section className="card" aria-labelledby="member-board-heading">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow">Squad board</p>
                <h2 id="member-board-heading" className="mt-2 text-heading text-cream">
                  {checkedInCount} of {crew.members.length} checked in today.
                </h2>
              </div>
              <span className="shrink-0 rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-caption-sm font-bold text-muted">
                {nudgeModeLabel(activeMode)}
              </span>
            </div>
            <p className="mt-2 text-caption text-muted">
              Nudge anyone who hasn&rsquo;t checked in yet, or cover a missed day with grace.
            </p>

            <ul className="mt-4 space-y-2.5">
              {rows.map((row) => (
                <li
                  key={row.member.id}
                  className="rounded-[14px] border border-line bg-black/20 p-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={[
                        'grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border text-[17px]',
                        row.accent
                          ? 'border-lime/25 bg-lime/10'
                          : 'border-line bg-white/[0.04]',
                      ].join(' ')}
                    >
                      {row.member.avatar}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-body font-bold text-cream">
                        <span className="truncate">{row.member.name}</span>
                        {row.member.isSelf && (
                          <span className="shrink-0 rounded-full bg-lime/10 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-lime">
                            You
                          </span>
                        )}
                        {row.member.simulated && (
                          <span className="shrink-0 rounded-full border border-line bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-muted">
                            Sim
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-caption-sm text-muted">{row.detail}</p>
                    </div>
                    <span
                      className={[
                        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-caption-sm font-bold',
                        row.accent
                          ? 'border-lime/25 bg-lime/10 text-lime'
                          : 'border-line bg-white/[0.04] text-muted',
                      ].join(' ')}
                    >
                      <span aria-hidden="true">{row.badge}</span>
                      {row.label}
                    </span>
                  </div>

                  {(row.canNudge || row.latestMiss) && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                      <p className="min-w-0 text-caption-sm text-muted">
                        {row.latestMiss
                          ? row.latestMiss === yesterday
                            ? 'Missed yesterday'
                            : `Missed ${formatShortDay(row.latestMiss)}`
                          : 'Still time to pull up today'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {row.canNudge && (
                          <button
                            type="button"
                            onClick={() => handleNudge(row.member)}
                            aria-label={`Nudge ${row.member.name}`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-line bg-white/[0.05] px-3.5 text-caption-sm font-bold text-cream transition hover:border-lime/35 hover:text-lime active:scale-[0.98]"
                          >
                            <Bell size={14} aria-hidden="true" />
                            {activeMode === 'roast'
                              ? 'Roast nudge'
                              : activeMode === 'hype'
                                ? 'Hype nudge'
                                : 'Nudge'}
                          </button>
                        )}
                        {row.latestMiss && graceLeft > 0 && (
                          <button
                            type="button"
                            onClick={() => handleCover(row.member, row.latestMiss as string)}
                            aria-label={`Cover ${formatShortDay(row.latestMiss)} for ${row.member.name} with a grace token`}
                            className="btn-pill min-h-[44px] px-3.5 text-caption-sm"
                          >
                            <Shield size={14} aria-hidden="true" />
                            Cover {dateWord(row.latestMiss)}
                          </button>
                        )}
                        {row.latestMiss && graceLeft === 0 && (
                          <span className="text-caption-sm font-bold text-muted">
                            Grace refills Monday
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] border border-line bg-black/20 p-3">
              <p className="text-caption-sm leading-relaxed text-muted">
                <span className="font-bold text-cream">✅ Full · Minimum · Tiny</span> · ⏳ Not yet
                · 🛡️ Grace · 😴 Rest
              </p>
              {canSimulateNext && (
                <button
                  type="button"
                  onClick={handleSimulateNext}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-lime/25 bg-lime/[0.08] px-3.5 text-caption-sm font-bold text-lime transition hover:bg-lime/15"
                >
                  <Sparkles size={13} aria-hidden="true" />
                  Sim check-in
                </button>
              )}
            </div>
          </section>

          <section className="card" aria-labelledby="roast-heading">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-lime">
                  <MessageSquare size={15} aria-hidden="true" />
                  <p className="eyebrow text-lime">Roast Mode</p>
                </div>
                <h3 id="roast-heading" className="mt-2 text-heading-sm text-cream">
                  Opt-in. Crew-only. Never public.
                </h3>
                <p className="mt-1.5 text-caption text-muted">
                  Swaps crew nudge &amp; toast copy for friendly roasts like &ldquo;Skill issue.
                  Pull up.&rdquo; Pixel Bot always keeps its own tone.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.roastMode}
                aria-label="Toggle Roast Mode"
                onClick={handleToggleRoast}
                data-roast-toggle
                className={[
                  'relative inline-flex h-11 w-[58px] shrink-0 items-center rounded-full p-1 transition',
                  profile.roastMode
                    ? 'border border-lime/50 bg-lime/20'
                    : 'border border-line bg-white/[0.06]',
                ].join(' ')}
              >
                <span
                  aria-hidden="true"
                  className={[
                    'h-7 w-7 rounded-full transition-transform duration-150',
                    profile.roastMode
                      ? 'translate-x-[20px] bg-lime shadow-btn-lime'
                      : 'translate-x-0 bg-muted/80',
                  ].join(' ')}
                />
              </button>
            </div>

            {hypeActive && (
              <div
                className="mt-3.5 flex items-start gap-2.5 rounded-[13px] border border-lime/30 bg-lime/[0.08] px-3.5 py-3"
                data-hype-banner
              >
                <Flame size={16} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
                <p className="text-caption text-cream">
                  <span className="font-bold text-lime">Hype mode active ({hypeLeft}).</span> After
                  a 3+ day break, crew nudges auto-switch to hype copy for 48 hours — zero roasts.
                </p>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2 text-caption-sm text-muted">
              <span
                data-nudge-mode-pill
                className={[
                  'rounded-full border px-2.5 py-1 font-bold',
                  activeMode === 'roast'
                    ? 'border-lime/35 bg-lime/10 text-lime'
                    : activeMode === 'hype'
                      ? 'border-lime/35 bg-lime/15 text-lime'
                      : 'border-line bg-white/[0.04] text-cream',
                ].join(' ')}
              >
                Active: {nudgeModeLabel(activeMode)}
              </span>
              <span>No body insults. No public feed.</span>
            </div>

            {crewNudges.length > 0 && (
              <div className="mt-4 border-t border-line pt-3.5">
                <p className="text-caption-sm font-bold uppercase tracking-[0.12em] text-muted">
                  Recent nudges
                </p>
                <ul className="mt-2 space-y-1.5">
                  {crewNudges.slice(0, 3).map((nudge) => {
                    const target = crew.members.find((m) => m.id === nudge.toMemberId);
                    return (
                      <li
                        key={nudge.id}
                        className="rounded-[12px] border border-line bg-black/20 px-3 py-2 text-caption"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-cream">
                            To {target?.name ?? 'Crewmate'}
                          </span>
                          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-lime">
                            {nudge.mode}
                          </span>
                        </div>
                        <p className="mt-0.5 text-muted">&ldquo;{nudge.message}&rdquo;</p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>

      <BottomSheet
        open={crewSheetOpen}
        onClose={() => setCrewSheetOpen(false)}
        title="Start or join a crew"
        subtitle="Creating a new crew gives you a fresh invite code and demo squadmates. Your personal streak stays safe."
      >
        <form onSubmit={handleCreateCrewSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="sheet-crew-name"
              className="mb-1.5 block text-caption font-bold text-muted"
            >
              New crew name
            </label>
            <input
              id="sheet-crew-name"
              className="input"
              value={newCrewName}
              onChange={(e) => setNewCrewName(e.target.value)}
              placeholder="Day Ones"
              maxLength={28}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {WEEKLY_GOAL_PRESETS.map((goal) => {
              const active = newCrewGoal === goal;
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => setNewCrewGoal(goal)}
                  aria-pressed={active}
                  className={[
                    'min-h-[44px] rounded-[13px] border text-caption font-bold transition',
                    active
                      ? 'border-lime bg-lime text-ink shadow-btn-lime'
                      : 'border-line bg-white/[0.04] text-cream hover:border-lime/30',
                  ].join(' ')}
                >
                  {goal} / wk
                </button>
              );
            })}
          </div>
          <button type="submit" className="btn-primary">
            Create new crew
          </button>
        </form>

        <form onSubmit={handleJoinSubmit} className="mt-4 space-y-2.5 border-t border-line pt-4">
          <label
            htmlFor="sheet-join-code"
            className="block text-caption font-bold text-muted"
          >
            Or join with a code
          </label>
          <div className="flex gap-2">
            <input
              id="sheet-join-code"
              className="input min-w-0 flex-1 font-mono uppercase tracking-[0.1em]"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="SHOWUP-AB12"
              maxLength={14}
            />
            <button type="submit" className="btn-pill shrink-0 px-4">
              Join
            </button>
          </div>
        </form>
      </BottomSheet>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

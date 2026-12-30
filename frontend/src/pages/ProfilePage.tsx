import { useRef, useState } from 'react';
import {
  Bell,
  Bot,
  Clock,
  Dumbbell,
  Maximize2,
  MessageSquare,
  Monitor,
  Pencil,
  Shield,
  Smartphone,
  Sparkles,
  Target,
  Trash2,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BottomSheet } from '../components/BottomSheet';
import { ClockPicker } from '../components/ClockPicker';
import { PixelBot } from '../components/PixelBot';
import { ScreenHeader } from '../components/ScreenHeader';
import { Toast, type ToastData } from '../components/Toast';
import { useBotMood } from '../hooks/useBotMood';
import { useShellLayout } from '../hooks/useShellLayout';
import { useTodayKey } from '../hooks/useTodayKey';
import { BOT_LABELS, BOT_MOODS, moodName, type BotMood } from '../lib/botMoods';
import { selfMember } from '../lib/crew';
import { formatTime12h } from '../lib/date';
import {
  formatDefaultHeader,
  identityForDefault,
  normalizeDefaultLabel,
} from '../lib/defaults';
import { graceUsedCount } from '../lib/grace';
import {
  getNotificationPermission,
  isQuietHours,
  notificationKindLabel,
  showBrowserNotification,
} from '../lib/notifications';
import { getTodaySessions } from '../lib/sessionTemplates';
import { pluralize } from '../lib/streak';
import { getLiveStats, useAppStore } from '../store/appStore';

type PreferencePreview = {
  icon: LucideIcon;
  title: string;
  detail: string;
  stage: string;
};

const preferences: PreferencePreview[] = [
  {
    icon: Bot,
    title: 'Pixel Bot',
    detail:
      'Always on — never gated by Roast Mode. Nine moods, rotating lines and poke reactions. Force any mood with the dev controls below.',
    stage: 'Stage 3 · Live',
  },
  {
    icon: MessageSquare,
    title: 'Roast Mode',
    detail:
      'Opt-in jokes for crew nudges only. Auto-switches to Hype for 48h after a 3+ day break. Pixel Bot stays in your corner.',
    stage: 'Stage 4 · Live',
  },
  {
    icon: Bell,
    title: 'Notifications',
    detail:
      'Show-up reminder, +30m nudge, comeback and crew goal hit while the app is open. Quiet hours 10 PM–6 AM; max 1/day except comeback.',
    stage: 'Stage 5 · Live',
  },
  {
    icon: Users,
    title: 'Crew invite',
    detail: 'Copy and share your crew code, run the board and nudge the squad.',
    stage: 'Stage 4 · Live',
  },
  {
    icon: Dumbbell,
    title: 'Train, builder & logger',
    detail:
      '50-exercise library, 8 templates, custom exercise, session builder and a set-by-set logger with timer fast lane.',
    stage: 'Stage 7 · Live',
  },
  {
    icon: Clock,
    title: 'Default mode & analog clock',
    detail: 'Calm onboarding copy, four default modes and the reusable analog + digital time picker.',
    stage: 'Stage 6 · Live',
  },
];

const swatches = [
  { name: 'App bg', value: '#050706', className: 'bg-app' },
  { name: 'Top glow', value: '#101A10', className: 'bg-glow' },
  { name: 'Card from', value: '#0E1410', className: 'bg-card-from' },
  { name: 'Card to', value: '#151F16', className: 'bg-card-to' },
  { name: 'Lime accent', value: '#B7FF00', className: 'bg-lime' },
  { name: 'Main text', value: '#F4F7F2', className: 'bg-cream' },
  { name: 'Secondary text', value: '#A4AEA5', className: 'bg-muted' },
  { name: 'Button text', value: '#101800', className: 'bg-ink' },
];

function devMoodButtonClass(active: boolean): string {
  return [
    'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] border px-3 text-caption font-bold transition duration-150 active:scale-[0.98]',
    active
      ? 'border-lime bg-lime text-ink shadow-btn-lime'
      : 'border-line bg-white/[0.04] text-cream hover:border-lime/30 hover:bg-white/[0.06]',
  ].join(' ');
}

export function ProfilePage() {
  const layout = useShellLayout();
  const isExpanded = layout === 'expanded';
  const navigate = useNavigate();
  const today = useTodayKey();
  const profile = useAppStore((state) => state.profile);
  const crew = useAppStore((state) => state.crew);
  const checkIns = useAppStore((state) => state.checkIns);
  const graceUses = useAppStore((state) => state.graceUses);
  const desktopExpanded = useAppStore((state) => state.desktopExpanded);
  const toggleDesktopExpanded = useAppStore((state) => state.toggleDesktopExpanded);
  const resetAppData = useAppStore((state) => state.resetAppData);
  const setRoastMode = useAppStore((state) => state.setRoastMode);
  const setShowUpTime = useAppStore((state) => state.setShowUpTime);
  const leaveCrew = useAppStore((state) => state.leaveCrew);
  const activeMemberId = useAppStore((state) => state.activeMemberId);
  const setActiveMemberId = useAppStore((state) => state.setActiveMemberId);
  const setHypeWindowHours = useAppStore((state) => state.setHypeWindowHours);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);
  const setNotificationsEnabled = useAppStore((state) => state.setNotificationsEnabled);
  const notificationLog = useAppStore((state) => state.notificationLog);
  const devBotMood = useAppStore((state) => state.devBotMood);
  const setDevBotMood = useAppStore((state) => state.setDevBotMood);
  const { mood: botMood, liveMood } = useBotMood();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmLeaveCrew, setConfirmLeaveCrew] = useState(false);
  const [showSwitchProfile, setShowSwitchProfile] = useState(false);
  const [timeSheetOpen, setTimeSheetOpen] = useState(false);
  const [draftTime, setDraftTime] = useState('07:00');
  const [permState, setPermState] = useState(() => getNotificationPermission());
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastIdRef = useRef(0);

  const showToast = (title: string, body?: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, title, body });
  };

  const handleToggleNotifications = async () => {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      showToast('Reminders paused.', 'Browser notifications are turned off.');
      return;
    }
    const current = getNotificationPermission();
    if (current === 'default' && typeof Notification !== 'undefined') {
      try {
        const result = await Notification.requestPermission();
        setPermState(result);
        setNotificationsEnabled(true);
        showToast(
          result === 'granted' ? 'Reminders enabled.' : 'In-app reminders saved.',
          result === 'granted'
            ? 'Active while this tab is open. Quiet hours 10 PM–6 AM.'
            : 'Browser blocked native alerts — reminders will still log here.',
        );
        return;
      } catch {
        // Fall through.
      }
    }
    setPermState(current);
    setNotificationsEnabled(true);
    showToast(
      current === 'granted' ? 'Reminders enabled.' : 'Reminder schedule enabled.',
      'Runs while the app is open. Quiet hours 10 PM–6 AM; max 1/day except comeback.',
    );
  };

  const handleTestNotification = () => {
    if (isQuietHours(new Date())) {
      showToast('Quiet hours active (10 PM–6 AM).', 'Scheduled reminders wait until 6:00 AM.');
      return;
    }
    const title = 'Showed Up — Tiny counts.';
    const body = `Quick check from Pixel Bot. Your ${formatTime12h(profile?.showUpTime ?? '07:00')} slot protects the streak.`;
    const sentNative = showBrowserNotification(title, body);
    showToast(
      sentNative ? 'Test notification sent.' : 'Test preview (in-app).',
      sentNative
        ? body
        : 'Browser alerts aren’t permitted here — native notifications show when allowed.',
    );
  };

  if (!profile) return null;

  const { plan } = getTodaySessions(profile);
  const selfId = selfMember(crew)?.id;
  const { streak, evidenceCount } = getLiveStats(checkIns, today, {
    graceUses,
    selfMemberId: selfId,
  });
  const graceUsed = graceUsedCount(graceUses, today);
  const graceTotal = crew?.graceTokensTotal ?? 0;

  const modeLabel =
    layout === 'phone'
      ? 'Phone preview · 430px'
      : layout === 'expanded'
        ? 'Expanded desktop'
        : 'Mobile full-bleed';

  const modeDetail =
    layout === 'phone'
      ? 'You are viewing the 430px phone canvas on desktop. Expand when you want the wider board.'
      : layout === 'expanded'
        ? 'Sidebar navigation with a wider canvas so two-column cards have room to breathe.'
        : 'Full-bleed layout with the floating glass bottom nav. Desktop preview controls appear at 1024px and up.';

  const handleReset = () => {
    resetAppData();
    navigate('/onboarding', { replace: true });
  };

  return (
    <div>
      <ScreenHeader
        eyebrow="Who you're becoming"
        title="Profile"
        subtitle="Identity first. Settings second. Your setup and evidence live on this device."
      />

      <div
        className={
          isExpanded
            ? 'grid grid-cols-[0.95fr_1.05fr] items-start gap-4'
            : 'space-y-4'
        }
      >
        <div className="space-y-4">
          <section className="card" aria-labelledby="profile-card-heading">
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="grid h-16 w-16 shrink-0 place-items-center rounded-[20px] bg-lime text-2xl shadow-btn-lime"
              >
                {profile.avatar}
              </span>
              <div className="min-w-0">
                <p className="eyebrow">Your profile</p>
                <h2 id="profile-card-heading" className="mt-1.5 truncate text-heading-lg text-cream">
                  {profile.name}
                </h2>
                <p className="mt-1 truncate text-caption text-muted">
                  {crew ? `Crew: ${crew.name}` : 'No crew yet'}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-[14px] border border-lime/20 bg-lime/[0.06] p-4">
              <p className="eyebrow text-lime">Default mode</p>
              <p className="mt-1.5 text-heading-sm text-cream">
                {formatDefaultHeader(profile.identityStatement)}
              </p>
              <p className="mt-1 text-caption text-muted">
                You&rsquo;re {identityForDefault(profile.identityStatement)}.
              </p>
            </div>

            <dl className="mt-4 space-y-3">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border border-line bg-white/[0.04] text-lime"
                >
                  <Clock size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <dt className="text-caption-sm text-muted">Daily time</dt>
                  <dd className="text-body font-bold text-cream">
                    {formatTime12h(profile.showUpTime)}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraftTime(profile.showUpTime);
                    setTimeSheetOpen(true);
                  }}
                  aria-label="Edit daily show-up time"
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption-sm font-bold text-cream transition hover:border-lime/35 hover:text-lime"
                >
                  <Pencil size={13} aria-hidden="true" />
                  Edit
                </button>
              </div>
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border border-line bg-white/[0.04] text-lime"
                >
                  <Target size={17} />
                </span>
                <div className="min-w-0">
                  <dt className="text-caption-sm text-muted">Default on a bad day</dt>
                  <dd className="text-body font-bold text-cream">
                    {plan.name} · {plan.minimum.durationMin} min
                  </dd>
                  <dd className="mt-0.5 text-caption-sm text-muted">
                    Full {plan.full.durationMin} min · Minimum {plan.minimum.durationMin} min · Tiny{' '}
                    {plan.tiny.durationMin} min. All three count the same.
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-5 space-y-2.5">
              <Link to="/onboarding" className="btn-secondary">
                <Pencil size={16} className="text-lime" aria-hidden="true" />
                Edit setup
              </Link>

              {confirmReset ? (
                <div className="rounded-[14px] border border-line bg-black/30 p-3.5">
                  <p className="text-caption font-bold text-cream">Reset everything?</p>
                  <p className="mt-1 text-caption-sm text-muted">
                    Profile, crew, grace tokens and {evidenceCount}{' '}
                    {pluralize(evidenceCount, 'checkmark')} of history will be cleared. This
                    can&rsquo;t be undone.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="btn-secondary min-h-[44px] px-3 text-caption"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] border border-lime/40 bg-lime px-3 text-caption font-bold text-ink shadow-btn-lime transition hover:brightness-105 active:scale-[0.98]"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Reset everything
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full px-4 text-caption font-bold text-muted transition hover:bg-white/[0.04] hover:text-cream"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Reset data
                </button>
              )}
            </div>
          </section>

          <section className="card" aria-label="Your live evidence totals">
            <p className="eyebrow text-lime">Your evidence</p>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              <div className="rounded-[13px] border border-lime/20 bg-lime/[0.06] p-3">
                <p className="text-heading-lg text-lime">{evidenceCount}</p>
                <p className="mt-1 text-caption-sm leading-snug text-muted">checkmarks</p>
              </div>
              <div className="rounded-[13px] border border-line bg-black/20 p-3">
                <p className="text-heading-lg text-cream">{streak.current}</p>
                <p className="mt-1 text-caption-sm leading-snug text-muted">day streak</p>
              </div>
              <div className="rounded-[13px] border border-line bg-black/20 p-3">
                <p className="text-heading-lg text-cream">{streak.longest}</p>
                <p className="mt-1 text-caption-sm leading-snug text-muted">longest streak</p>
              </div>
            </div>
            <p className="mt-3 text-caption-sm text-muted">
              Evidence, not metrics. Tiny counts the same as Full; rest days and grace tokens
              protect a streak without adding a checkmark.
            </p>
            {crew && (
              <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3 py-1.5 text-caption-sm font-bold text-muted">
                <Shield size={13} className="text-lime" aria-hidden="true" />
                {graceUsed} of {graceTotal} grace tokens used this week
              </p>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <section className="card" aria-labelledby="preferences-heading">
            <p className="eyebrow">Preferences preview</p>
            <h2 id="preferences-heading" className="mt-2 text-heading text-cream">
              Your rules, your crew.
            </h2>

            <ul className="mt-4 space-y-2.5">
              {preferences.map((preference) => {
                const Icon = preference.icon;
                return (
                  <li
                    key={preference.title}
                    className="flex items-start gap-3 rounded-[14px] border border-line bg-black/20 p-3"
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] border border-line bg-white/[0.04] text-lime"
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-body font-bold text-cream">{preference.title}</p>
                        <span className="rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-caption-sm font-bold text-muted">
                          {preference.stage}
                        </span>
                      </div>
                      <p className="mt-1 text-caption text-muted">{preference.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="mt-3 text-caption-sm text-muted">
              Stages 0–7 are live. Notifications run via the browser Notification API while the
              app is open (no true background push server). The Crew feed is a preview until
              Stage 8 adds posts and likes.
            </p>

            <div className="mt-4 rounded-[14px] border border-line bg-black/20 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-caption font-bold text-cream">Browser notifications</p>
                  <p className="mt-0.5 text-caption-sm text-muted">
                    While app is open · quiet hours 10 PM–6 AM · max 1/day (except comeback).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notificationsEnabled}
                  aria-label="Toggle browser notifications"
                  onClick={handleToggleNotifications}
                  data-notifications-toggle
                  className={[
                    'relative inline-flex h-11 w-[58px] shrink-0 items-center rounded-full p-1 transition',
                    notificationsEnabled
                      ? 'border border-lime/50 bg-lime/20'
                      : 'border border-line bg-white/[0.06]',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      'h-7 w-7 rounded-full transition-transform duration-150',
                      notificationsEnabled
                        ? 'translate-x-[20px] bg-lime shadow-btn-lime'
                        : 'translate-x-0 bg-muted/80',
                    ].join(' ')}
                  />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-caption-sm text-muted">
                  Permission:{' '}
                  <span className="font-bold text-cream">
                    {permState === 'granted'
                      ? 'Allowed'
                      : permState === 'denied'
                        ? 'Blocked in browser'
                        : permState === 'unsupported'
                          ? 'In-app only'
                          : 'Not asked yet'}
                  </span>
                  {isQuietHours(new Date()) ? ' · Quiet hours now' : ''}
                </span>
                <button
                  type="button"
                  onClick={handleTestNotification}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-lime/25 bg-lime/[0.08] px-3.5 text-caption-sm font-bold text-lime transition hover:bg-lime/15"
                >
                  Send test
                </button>
              </div>
              {notificationLog.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                  {notificationLog.slice(0, 2).map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-[10px] border border-line bg-black/25 px-3 py-2 text-caption-sm"
                    >
                      <span className="font-bold text-lime">
                        {notificationKindLabel(entry.kind)}
                      </span>{' '}
                      <span className="text-muted">· {entry.date}</span>
                      <p className="mt-0.5 text-cream">{entry.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-[14px] border border-line bg-black/20 p-3.5">
              <div className="min-w-0">
                <p className="text-caption font-bold text-cream">Roast Mode (crew nudges)</p>
                <p className="mt-0.5 text-caption-sm text-muted">
                  Opt-in, crew-only. Never changes Pixel Bot&rsquo;s core tone.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.roastMode}
                aria-label="Toggle Roast Mode"
                onClick={() => setRoastMode(!profile.roastMode)}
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

            {crew ? (
              <div className="mt-3 rounded-[14px] border border-line bg-black/20 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-caption font-bold text-cream">Crew · {crew.name}</p>
                    <p className="mt-0.5 font-mono text-caption-sm text-muted">{crew.code}</p>
                  </div>
                  <Link
                    to="/crew"
                    className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-white/[0.04] px-3.5 text-caption-sm font-bold text-cream transition hover:border-lime/30 hover:text-lime"
                  >
                    Manage / invite
                  </Link>
                </div>
                {confirmLeaveCrew ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <p className="text-caption-sm text-muted">
                      Leave {crew.name}? Personal check-ins stay safe.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmLeaveCrew(false)}
                        className="min-h-[44px] rounded-full border border-line px-3.5 text-caption-sm font-bold text-muted"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          leaveCrew();
                          setConfirmLeaveCrew(false);
                        }}
                        className="min-h-[44px] rounded-full bg-lime px-3.5 text-caption-sm font-bold text-ink"
                      >
                        Leave crew
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmLeaveCrew(true)}
                    className="mt-1 inline-flex min-h-[44px] items-center text-caption-sm font-bold text-muted underline-offset-2 hover:text-cream hover:underline"
                  >
                    Leave crew
                  </button>
                )}
              </div>
            ) : (
              <Link
                to="/crew"
                className="btn-secondary mt-3 min-h-[46px] text-caption"
              >
                <Users size={15} className="text-lime" aria-hidden="true" />
                Create or join a crew
              </Link>
            )}
          </section>

          <section className="card" aria-labelledby="display-mode-heading">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow">Display mode</p>
                <h2 id="display-mode-heading" className="mt-2 text-heading text-cream">
                  {modeLabel}
                </h2>
                <p className="mt-1.5 text-caption text-muted">{modeDetail}</p>
              </div>
              <span
                aria-hidden="true"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-lime/25 bg-lime/10 text-lime"
              >
                {layout === 'expanded' ? <Monitor size={19} /> : <Smartphone size={19} />}
              </span>
            </div>

            {layout !== 'mobile' ? (
              <button type="button" onClick={toggleDesktopExpanded} className="btn-secondary mt-4">
                {desktopExpanded ? (
                  <Smartphone size={17} aria-hidden="true" />
                ) : (
                  <Maximize2 size={17} aria-hidden="true" />
                )}
                {desktopExpanded ? 'Back to phone preview' : 'Expand to desktop'}
              </button>
            ) : (
              <p className="mt-4 rounded-[14px] border border-line bg-black/20 px-4 py-3 text-caption text-muted">
                Open Showed Up on a screen at least 1024px wide to switch between the 430px phone
                preview and expanded desktop.
              </p>
            )}

            <p className="mt-3 text-caption-sm text-muted">
              Saved under{' '}
              <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-cream">
                showedup_state_v1
              </code>{' '}
              in{' '}
              <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-cream">
                localStorage
              </code>
              .
            </p>
          </section>
        </div>
      </div>

      <section className="card mt-4" aria-labelledby="bot-dev-heading" data-bot-dev-controls>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 basis-[260px]">
            <p className="eyebrow text-lime">Dev controls · Stage 3</p>
            <h2 id="bot-dev-heading" className="mt-2 text-heading text-cream">
              Force a Pixel Bot mood.
            </h2>
            <p className="mt-1.5 text-caption text-muted">
              Preview all nine moods on Home, Recap and the sidebar. The override lasts for this
              browser session only and never touches your saved data. Pick{' '}
              <span className="font-bold text-cream">Auto</span> to return to the live mood (
              <span data-live-bot-label className="font-bold text-lime">
                {BOT_LABELS[liveMood]}
              </span>
              ).
            </p>
            <p className="mt-2 text-caption-sm text-muted">
              Forced moods keep the bot&rsquo;s own lines: happy and comeback never show angry or
              sad copy, and the bot is never gated by Roast Mode.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-center gap-2">
            <span className="grid h-[116px] w-[116px] place-items-center rounded-[22px] border border-line bg-black/25">
              <PixelBot mood={botMood} size="md" />
            </span>
            <span
              data-bot-label
              className="inline-flex items-center whitespace-nowrap rounded-full border border-lime/30 bg-lime/[0.08] px-2.5 py-1 text-caption-sm font-bold uppercase leading-none tracking-[0.08em] text-lime"
            >
              {BOT_LABELS[botMood]}
            </span>
          </div>
        </div>

        <div
          className={`mt-4 grid gap-2.5 ${isExpanded ? 'grid-cols-5' : 'grid-cols-2'}`}
          role="group"
          aria-label="Force Pixel Bot mood"
        >
          <button
            type="button"
            onClick={() => setDevBotMood(null)}
            aria-pressed={devBotMood === null}
            data-mood="auto"
            className={devMoodButtonClass(devBotMood === null)}
          >
            <Sparkles size={14} aria-hidden="true" />
            Auto (live)
          </button>
          {BOT_MOODS.map((mood: BotMood) => (
            <button
              key={mood}
              type="button"
              onClick={() => setDevBotMood(mood)}
              aria-pressed={devBotMood === mood}
              data-mood={mood}
              className={devMoodButtonClass(devBotMood === mood)}
            >
              {moodName(mood)}
            </button>
          ))}
        </div>
        <p className="mt-3 text-caption-sm text-muted" role="status" aria-live="polite">
          {devBotMood
            ? `Forced mood: ${moodName(devBotMood)}. Home, Recap and the sidebar now show it.`
            : `Live mood: ${moodName(liveMood)}. Derived from today's check-ins, misses and your show-up time.`}
        </p>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-caption font-bold text-cream">Stage 4 demo helpers</p>
              <p className="text-caption-sm text-muted">
                Test the 48h Hype post-break override or hidden Switch profile toggle.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setHypeWindowHours(48)}
                className="min-h-[44px] rounded-full border border-lime/25 bg-lime/[0.08] px-3.5 text-caption-sm font-bold text-lime hover:bg-lime/15"
              >
                Trigger 48h Hype
              </button>
              <button
                type="button"
                onClick={() => setHypeWindowHours(0)}
                className="min-h-[44px] rounded-full border border-line bg-white/[0.04] px-3.5 text-caption-sm font-bold text-muted hover:text-cream"
              >
                Clear Hype
              </button>
              <button
                type="button"
                onClick={() => setShowSwitchProfile((v) => !v)}
                aria-expanded={showSwitchProfile}
                className="min-h-[44px] rounded-full border border-line bg-white/[0.04] px-3.5 text-caption-sm font-bold text-cream hover:border-lime/30"
              >
                Switch profile
              </button>
            </div>
          </div>

          {showSwitchProfile && crew && (
            <div className="mt-3 rounded-[14px] border border-line bg-black/25 p-3">
              <p className="mb-2 text-caption-sm text-muted">
                Act as another crew member (session-only preview — affects who sends nudges on
                Crew).
              </p>
              <div className="grid grid-cols-2 gap-2">
                {crew.members.map((member) => {
                  const selected =
                    activeMemberId === null ? member.isSelf : activeMemberId === member.id;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setActiveMemberId(member.isSelf ? null : member.id)}
                      aria-pressed={selected}
                      className={devMoodButtonClass(selected)}
                    >
                      <span aria-hidden="true">{member.avatar}</span>
                      <span className="truncate">{member.name}</span>
                      {member.isSelf && <span className="text-[10px] opacity-75">(You)</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="card mt-4" aria-labelledby="palette-heading">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">Design tokens</p>
            <h2 id="palette-heading" className="mt-2 text-heading text-cream">
              Tokens on lock.
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-2.5 py-1.5 text-caption-sm font-bold text-muted">
            <Sparkles size={12} className="text-lime" aria-hidden="true" />
            From tailwind.config.js
          </span>
        </div>

        <ul className={`mt-4 grid gap-2.5 ${isExpanded ? 'grid-cols-4' : 'grid-cols-2'}`}>
          {swatches.map((swatch) => (
            <li
              key={swatch.name}
              className="flex items-center gap-3 rounded-[14px] border border-line bg-black/20 p-2.5"
            >
              <span
                aria-hidden="true"
                className={`h-9 w-9 shrink-0 rounded-[11px] border border-white/10 ${swatch.className}`}
              />
              <span className="min-w-0">
                <span className="block truncate text-caption font-bold text-cream">
                  {swatch.name}
                </span>
                <span className="block font-mono text-caption-sm text-muted">{swatch.value}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <BottomSheet
        open={timeSheetOpen}
        onClose={() => setTimeSheetOpen(false)}
        title="When do you usually move?"
        subtitle="Pick a time you can actually hit. Not your ideal time."
      >
        <ClockPicker
          value={draftTime}
          onChange={setDraftTime}
          ariaLabel="Edit your daily show-up time"
        />
        <button
          type="button"
          onClick={() => {
            setShowUpTime(draftTime);
            setTimeSheetOpen(false);
            showToast(
              'Daily time updated.',
              `${normalizeDefaultLabel(profile.identityStatement)} · ${formatTime12h(draftTime)}`,
            );
          }}
          className="btn-primary mt-5"
        >
          Save time
        </button>
      </BottomSheet>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Flame,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { ClockPicker } from '../components/ClockPicker';
import { ScreenHeader } from '../components/ScreenHeader';
import { useShellLayout } from '../hooks/useShellLayout';
import { DEFAULT_CREW_NAME, DEFAULT_PROFILE_NAME, DEMO_SQUAD_MEMBERS } from '../lib/crew';
import { formatTime12h } from '../lib/date';
import {
  DEFAULT_MODES,
  normalizeDefaultLabel,
  roundToNext5Min,
} from '../lib/defaults';
import { planForTemplateId, SESSION_PLANS } from '../lib/sessionTemplates';
import type { CrewMember } from '../lib/types';
import { useAppStore } from '../store/appStore';

const STEP_META = [
  {
    title: 'Set your default.',
    subtitle: 'This is how the app talks to you. Change it later.',
  },
  {
    title: 'When do you usually move?',
    subtitle: 'Pick a time you can actually hit. Not your ideal time.',
  },
  {
    title: 'What counts on a bad day?',
    subtitle: 'The version you can do on your worst day. It still protects your streak.',
  },
  {
    title: 'Assemble the squad.',
    subtitle: 'Small crew, quiet accountability. Name your squad to wrap up.',
  },
];

function SummaryRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-[14px] border border-line bg-black/20 p-3">
      <span
        aria-hidden="true"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] border border-lime/20 bg-lime/[0.08] text-lime"
      >
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <dt className="text-caption-sm text-muted">{label}</dt>
        <dd className="mt-0.5 text-body font-bold text-cream">{value}</dd>
      </div>
    </div>
  );
}

export function OnboardingPage() {
  const isExpanded = useShellLayout() === 'expanded';
  const navigate = useNavigate();
  const existingProfile = useAppStore((state) => state.profile);
  const existingCrew = useAppStore((state) => state.crew);
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);

  const initialPlan = planForTemplateId(existingProfile?.minimumSession?.id);
  const initialDefault = existingProfile?.identityStatement
    ? normalizeDefaultLabel(existingProfile.identityStatement)
    : null;

  const [step, setStep] = useState(0);
  const [defaultMode, setDefaultMode] = useState<string | null>(initialDefault);
  const [avatar, setAvatar] = useState<string>(
    existingProfile?.avatar ?? DEFAULT_MODES[0].emoji,
  );
  // Default on open: existing time (editing) or current time rounded to next 5 min.
  // A time is always set by default, so Continue is enabled from the start.
  const [showUpTime, setShowUpTime] = useState<string>(
    () => existingProfile?.showUpTime ?? roundToNext5Min(new Date()),
  );
  const [planId, setPlanId] = useState(initialPlan.id);
  const [name, setName] = useState(existingProfile?.name ?? DEFAULT_PROFILE_NAME);
  const [crewName, setCrewName] = useState(existingCrew?.name ?? DEFAULT_CREW_NAME);

  const isEditing = existingProfile !== null;
  const selectedPlan = SESSION_PLANS.find((plan) => plan.id === planId) ?? SESSION_PLANS[0];
  const meta = STEP_META[step];

  const selectDefaultMode = (value: string, emoji: string) => {
    setDefaultMode(value);
    setAvatar(emoji);
    setStep(1);
  };

  const selectPlan = (id: string) => {
    setPlanId(id);
    setStep(3);
  };

  const handleFinish = () => {
    const chosenMode = defaultMode ?? DEFAULT_MODES[0].label;
    completeOnboarding({
      name,
      avatar,
      identityStatement: chosenMode,
      showUpTime,
      minimumSession: selectedPlan.minimum,
      crewName,
    });
    navigate('/', { replace: true });
  };

  const previewName = name.trim() || DEFAULT_PROFILE_NAME;
  const previewCrewName = crewName.trim() || DEFAULT_CREW_NAME;
  const previewMembers: CrewMember[] = existingCrew
    ? existingCrew.members.map((member) =>
        member.isSelf
          ? { ...member, name: previewName, avatar, isSelf: true }
          : member,
      )
    : [
        { id: 'preview-self', name: previewName, avatar, isSelf: true },
        ...DEMO_SQUAD_MEMBERS,
      ];

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <div className="mb-5 flex items-center justify-between gap-2">
        <BrandMark />
        {isEditing ? (
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption font-bold text-cream transition duration-150 hover:border-lime/30 hover:text-lime"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back home
          </Link>
        ) : (
          <span className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-lime/25 bg-lime/[0.08] px-3 text-caption-sm font-bold text-lime">
            <Sparkles size={13} aria-hidden="true" />4 steps
          </span>
        )}
      </div>

      <div className="mb-5 flex items-center gap-2" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
              index <= step ? 'bg-lime' : 'bg-white/10'
            }`}
          />
        ))}
      </div>

      <ScreenHeader
        eyebrow={`Setup · Step ${step + 1} of 4`}
        title={meta.title}
        subtitle={meta.subtitle}
      />

      <div
        className={
          isExpanded
            ? 'grid grid-cols-[1.08fr_0.92fr] items-start gap-4'
            : 'space-y-4'
        }
      >
        <section className="card" aria-label={`Setup step ${step + 1}: ${meta.title}`}>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(0, current - 1))}
              className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3.5 text-caption font-bold text-cream transition hover:border-lime/30 hover:text-lime"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Back
            </button>
          )}

          {step === 0 && (
            <div>
              <p className="eyebrow text-lime">Choose one</p>
              <ul className="mt-3 space-y-2.5">
                {DEFAULT_MODES.map((option) => {
                  const selected = defaultMode === option.label;
                  return (
                    <li key={option.label}>
                      <button
                        type="button"
                        onClick={() => selectDefaultMode(option.label, option.emoji)}
                        aria-pressed={selected}
                        className={[
                          'flex min-h-[68px] w-full items-center gap-3 rounded-[16px] border px-4 py-3 text-left transition duration-150 active:scale-[0.99]',
                          selected
                            ? 'border-lime/50 bg-lime/10'
                            : 'border-line bg-white/[0.03] hover:border-lime/30 hover:bg-white/[0.05]',
                        ].join(' ')}
                      >
                        <span
                          aria-hidden="true"
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-line bg-black/25 text-xl"
                        >
                          {option.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-body font-bold text-cream">
                            {option.label}
                          </span>
                          <span className="mt-0.5 block text-caption text-muted">
                            {option.blurb}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={[
                            'grid h-7 w-7 shrink-0 place-items-center rounded-full border transition',
                            selected
                              ? 'border-lime bg-lime text-ink'
                              : 'border-line bg-white/[0.03] text-muted',
                          ].join(' ')}
                        >
                          {selected ? <Check size={15} strokeWidth={3} /> : <ArrowRight size={15} />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {step === 1 && (
            <div>
              <p className="eyebrow text-lime">Daily time</p>
              <div className="mt-3">
                <ClockPicker
                  value={showUpTime}
                  onChange={setShowUpTime}
                  ariaLabel="Pick your daily movement time"
                />
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-primary mt-5"
              >
                Continue
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              <p className="mt-2.5 text-center text-caption-sm text-muted">
                You can change this later in Profile.
              </p>
            </div>
          )}

          {step === 2 && (
            <div>
              <p className="eyebrow text-lime">Bad-day default</p>
              <ul className="mt-3 space-y-2.5">
                {SESSION_PLANS.map((plan) => {
                  const selected = planId === plan.id;
                  return (
                    <li key={plan.id}>
                      <button
                        type="button"
                        onClick={() => selectPlan(plan.id)}
                        aria-pressed={selected}
                        className={[
                          'flex min-h-[80px] w-full items-start gap-3 rounded-[16px] border px-4 py-3.5 text-left transition duration-150 active:scale-[0.99]',
                          selected
                            ? 'border-lime/50 bg-lime/10'
                            : 'border-line bg-white/[0.03] hover:border-lime/30 hover:bg-white/[0.05]',
                        ].join(' ')}
                      >
                        <span
                          aria-hidden="true"
                          className={[
                            'mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[11px] border',
                            selected
                              ? 'border-lime bg-lime text-ink'
                              : 'border-line bg-black/25 text-muted',
                          ].join(' ')}
                        >
                          {selected ? <Check size={15} strokeWidth={3} /> : <Target size={15} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-body font-bold text-cream">{plan.name}</span>
                            <span className="rounded-full border border-line bg-black/20 px-2 py-0.5 text-caption-sm font-bold text-lime">
                              {plan.minimum.durationMin} min minimum
                            </span>
                          </span>
                          <span className="mt-1 block text-caption text-muted">
                            {plan.tagline}
                          </span>
                          <span className="mt-1 block text-caption-sm text-muted">
                            {plan.minimum.exercises.map((exercise) => exercise.name).join(' · ')}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-caption-sm text-muted">
                Full ({selectedPlan.full.durationMin} min) and Tiny ({selectedPlan.tiny.durationMin}{' '}
                min) versions come from the same plan. All three count the same.
              </p>
            </div>
          )}

          {step === 3 && (
            <div>
              <div className="grid grid-cols-1 gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-caption font-bold text-cream">Your name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={24}
                    placeholder={DEFAULT_PROFILE_NAME}
                    autoComplete="nickname"
                    className="input"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-caption font-bold text-cream">Crew name</span>
                  <input
                    type="text"
                    value={crewName}
                    onChange={(event) => setCrewName(event.target.value)}
                    maxLength={28}
                    placeholder={DEFAULT_CREW_NAME}
                    className="input"
                  />
                </label>
              </div>

              <div className="mt-4 rounded-[16px] border border-line bg-black/20 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="eyebrow text-lime">Squad preview</p>
                  <span className="inline-flex items-center gap-1.5 text-caption-sm font-bold text-muted">
                    <Users size={13} aria-hidden="true" />
                    {previewMembers.length} members
                  </span>
                </div>
                <ul className="mt-3 space-y-2">
                  {previewMembers.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center gap-3 rounded-[13px] border border-line bg-white/[0.03] px-3 py-2"
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          'grid h-9 w-9 shrink-0 place-items-center rounded-[11px] text-[17px]',
                          member.isSelf
                            ? 'border border-lime/25 bg-lime/10'
                            : 'border border-line bg-black/20',
                        ].join(' ')}
                      >
                        {member.avatar}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-body font-bold text-cream">
                        {member.name}
                      </span>
                      <span
                        className={[
                          'shrink-0 rounded-full border px-2.5 py-1 text-caption-sm font-bold',
                          member.isSelf
                            ? 'border-lime/25 bg-lime/10 text-lime'
                            : 'border-line bg-white/[0.04] text-muted',
                        ].join(' ')}
                      >
                        {member.isSelf ? 'You' : 'Simulated'}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-caption-sm text-muted">
                  Simulated squadmates are demo data — they check in automatically so you can
                  test the crew loop right away.
                </p>
              </div>

              <button type="button" onClick={handleFinish} className="btn-primary mt-5">
                <Flame size={18} aria-hidden="true" />
                Let&rsquo;s cook.
              </button>
              <p className="mt-2 text-center text-caption-sm text-muted">
                {isEditing
                  ? 'Updates save straight to this device.'
                  : 'Everything saves locally on this device.'}
              </p>
            </div>
          )}
        </section>

        {isExpanded && (
          <aside className="card" aria-label="Your setup so far">
            <p className="eyebrow">Your setup</p>
            <h2 className="mt-2 text-heading text-cream">Summary.</h2>
            <dl className="mt-4 space-y-2.5">
              <SummaryRow
                icon={Sparkles}
                label="Default"
                value={defaultMode ? `${avatar} ${defaultMode}` : 'Choose one to start'}
              />
              <SummaryRow
                icon={Clock}
                label="Daily time"
                value={`${formatTime12h(showUpTime)}`}
              />
              <SummaryRow
                icon={Target}
                label="Bad-day default"
                value={`${selectedPlan.name} · ${selectedPlan.minimum.durationMin} min`}
              />
              <SummaryRow
                icon={Users}
                label="Squad"
                value={`${previewCrewName} · ${previewMembers.length} members`}
              />
            </dl>
            <p className="mt-4 text-caption-sm text-muted">
              Full {selectedPlan.full.durationMin} min · Minimum{' '}
              {selectedPlan.minimum.durationMin} min · Tiny {selectedPlan.tiny.durationMin} min.
              Every tier earns the same checkmark.
            </p>
          </aside>
        )}
      </div>
    </div>
  );
}

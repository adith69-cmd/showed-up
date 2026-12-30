import { Camera, Check, Flame, Home, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BOT_LABELS } from '../lib/botMoods';
import { pluralize } from '../lib/streak';
import { TIER_LABEL, type CheckIn, type StreakState } from '../lib/types';
import { PixelBot } from './PixelBot';

type CheckInCelebrationProps = {
  checkIn: CheckIn;
  evidenceCount: number;
  streak: StreakState;
  /** Mapped identity statement (e.g. "someone who trains daily"). */
  identityStatement?: string;
  /** True when yesterday was missed and this check-in is the comeback. */
  comeback?: boolean;
  onContinue?: () => void;
};

export function CheckInCelebration({
  checkIn,
  evidenceCount,
  streak,
  identityStatement = 'someone who trains daily',
  comeback = false,
  onContinue,
}: CheckInCelebrationProps) {
  const isTiny = checkIn.tier === 'tiny';

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col items-center text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/25 bg-lime/[0.08] px-3 py-1.5 text-caption-sm font-bold uppercase tracking-[0.12em] text-lime">
        <Sparkles size={13} aria-hidden="true" />
        Checkmark secured
      </span>

      <div className="relative mt-7">
        <span
          aria-hidden="true"
          className="animate-ring-glow absolute inset-0 rounded-full bg-lime/25 blur-2xl"
        />
        <span
          aria-hidden="true"
          className="animate-pop-in relative grid h-32 w-32 place-items-center rounded-full border-4 border-lime bg-lime text-ink shadow-btn-lime"
        >
          <Check size={68} strokeWidth={3.4} />
        </span>
      </div>

      <h1 className="animate-rise-in mt-6 text-display text-cream">
        Checkmark secured.{' '}
        <br />
        No cap.
      </h1>
      <p className="animate-rise-in mt-3 text-body text-muted">
        {isTiny ? 'Tiny session' : `${TIER_LABEL[checkIn.tier]} session`} · {checkIn.durationMin}{' '}
        min
        {isTiny ? ' · counts the same as Full' : ''}
        {checkIn.exercisesDone && checkIn.exercisesDone.length > 0
          ? ` · ${checkIn.exercisesDone.length} ${pluralize(checkIn.exercisesDone.length, 'move')} logged`
          : ''}
      </p>

      {comeback && (
        <div
          className="animate-rise-in mt-5 w-full rounded-[16px] border border-lime/30 bg-lime/[0.08] p-4 text-left"
          aria-label="Comeback secured"
        >
          <div className="flex flex-col items-center pb-3 text-center" data-comeback-bot>
            <PixelBot mood="comeback" size="lg" />
            <span
              data-bot-label
              className="mt-2 inline-flex items-center whitespace-nowrap rounded-full border border-lime/30 bg-lime/10 px-3 py-1.5 text-caption-sm font-bold uppercase leading-none tracking-[0.1em] text-lime"
            >
              {BOT_LABELS.comeback}
            </span>
          </div>
          <p className="eyebrow text-lime">Comeback secured</p>
          <p className="mt-1.5 text-heading-sm text-cream">
            Welcome back. No guilt. Pick up here.
          </p>
          <p className="mt-1 text-caption text-muted">
            Never miss twice, chat. You just did the hardest part.
          </p>
        </div>
      )}

      <section className="card mt-6 w-full border-lime/25 text-left" aria-label="Your receipt">
        <p className="eyebrow text-lime">Receipt</p>
        <p className="mt-2 text-heading-sm text-cream">
          You&rsquo;re {identityStatement}. That&rsquo;s {evidenceCount}{' '}
          {pluralize(evidenceCount, 'checkmark')}.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/25 bg-lime/10 px-3 py-1.5 text-caption font-bold text-lime">
            <Flame size={14} aria-hidden="true" />
            {streak.current} day streak
          </span>
          <span className="rounded-full border border-line bg-white/[0.04] px-3 py-1.5 text-caption font-semibold text-muted">
            Longest: {streak.longest} {pluralize(streak.longest, 'day')}
          </span>
        </div>

        {checkIn.notes && (
          <p className="mt-3 rounded-[13px] border border-line bg-black/20 px-3.5 py-3 text-body text-cream">
            &ldquo;{checkIn.notes}&rdquo;
          </p>
        )}
        {checkIn.photoName && (
          <p className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-3 py-1.5 text-caption-sm font-semibold text-muted">
            <Camera size={13} className="shrink-0 text-lime" aria-hidden="true" />
            <span className="truncate">{checkIn.photoName}</span>
          </p>
        )}
      </section>

      {onContinue ? (
        <button type="button" onClick={onContinue} className="btn-primary mt-5">
          Continue to post
        </button>
      ) : (
        <Link to="/" className="btn-primary mt-5">
          <Home size={17} aria-hidden="true" />
          Back home
        </Link>
      )}
      <p className="mt-3 text-caption-sm text-muted">
        {comeback
          ? 'Never miss twice, chat. Same time tomorrow?'
          : 'Same time tomorrow? Your next checkmark is already waiting.'}
      </p>
    </div>
  );
}

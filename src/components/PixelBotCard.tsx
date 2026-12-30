import { useEffect, useState } from 'react';
import { useBotMood } from '../hooks/useBotMood';
import {
  BOT_LABELS,
  BOT_LINES,
  BUBBLE_ROTATE_MS,
  POKE_LINES,
} from '../lib/botMoods';
import { PixelBot } from './PixelBot';
import { useAppStore } from '../store/appStore';

/**
 * Home's Pixel Bot companion card: md bot (96px), mood chip label, one rotating
 * speech-bubble line (every 6s, never the same line twice in a row), and poke
 * interaction (cycles poke lines + squish animation, then resumes mood lines).
 *
 * Always on — never gated by Roast Mode. When a mood has been forced from the
 * Profile dev controls, the whole card (art, label, copy) switches to it.
 */
export function PixelBotCard({ className = '' }: { className?: string }) {
  const { mood } = useBotMood();
  const likeBubblePending = useAppStore((state) => state.likeBubblePending);
  const consumeLikeBubble = useAppStore((state) => state.consumeLikeBubble);
  const [lineIndex, setLineIndex] = useState(0);
  const [pokeIndex, setPokeIndex] = useState(-1);
  const [pokeVisible, setPokeVisible] = useState(false);
  const [pokeSignal, setPokeSignal] = useState(0);
  const [epoch, setEpoch] = useState(0);
  const [prevMood, setPrevMood] = useState(mood);

  // Adjust state during render when the mood flips: a new mood starts on its
  // first line immediately, so copy from the old mood can never linger.
  if (mood !== prevMood) {
    setPrevMood(mood);
    setLineIndex(0);
    setPokeVisible(false);
  }

  useEffect(() => {
    const id = window.setInterval(() => {
      setPokeVisible(false);
      setLineIndex((index) => {
        const count = BOT_LINES[mood].length;
        return count > 0 ? (index + 1) % count : 0;
      });
    }, BUBBLE_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [mood, epoch]);

  const lines = BOT_LINES[mood];
  const safeLineIndex = lines.length > 0 ? lineIndex % lines.length : 0;
  const moodLine = lines.length > 0 ? lines[safeLineIndex] : '';
  const pokeLine = pokeIndex >= 0 ? POKE_LINES[pokeIndex % POKE_LINES.length] : null;
  const showingPoke = pokeVisible && pokeLine !== null;
  const displayLine = likeBubblePending ? 'Twin liked your post. Certified W.' : showingPoke ? (pokeLine as string) : moodLine;
  const lineKey = likeBubblePending ? 'liked-post' : showingPoke ? `poke-${pokeIndex}` : `${mood}-${safeLineIndex}`;

  useEffect(() => {
    if (!likeBubblePending) return;
    const id = window.setTimeout(consumeLikeBubble, 7000);
    return () => window.clearTimeout(id);
  }, [likeBubblePending, consumeLikeBubble]);

  const handlePoke = () => {
    setPokeIndex((index) => index + 1);
    setPokeVisible(true);
    setPokeSignal((signal) => signal + 1);
    // Give the poke line a fresh 6s window before mood lines resume.
    setEpoch((value) => value + 1);
  };

  return (
    <section
      className={`card relative overflow-hidden border-lime/20 ${className}`}
      aria-labelledby="pixel-bot-heading"
      data-bot-card
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-12 -top-14 h-40 w-40 rounded-full bg-lime/[0.09] blur-2xl"
      />
      <div className="relative flex items-center gap-3.5">
        <button
          type="button"
          onClick={handlePoke}
          aria-label="Poke Pixel Bot"
          className="group relative grid h-[104px] w-[104px] shrink-0 place-items-center rounded-[22px] border border-white/[0.07] bg-black/25 transition duration-150 hover:border-lime/35 active:scale-[0.98]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-full bg-lime/10 blur-xl transition duration-150 group-hover:bg-lime/20"
          />
          <PixelBot
            mood={mood}
            size="md"
            pokeSignal={pokeSignal}
            decorative
            className="relative"
          />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <h2 id="pixel-bot-heading" className="eyebrow">
              Pixel Bot
            </h2>
            <span
              data-bot-label
              className="inline-flex items-center whitespace-nowrap rounded-full border border-lime/30 bg-lime/[0.08] px-2.5 py-1 text-caption-sm font-bold uppercase leading-none tracking-[0.08em] text-lime"
            >
              {BOT_LABELS[mood]}
            </span>
          </div>

          <div className="mt-2.5 rounded-[14px] rounded-tl-[5px] border border-line bg-white/[0.04] px-3.5 py-2.5">
            <p
              key={lineKey}
              data-bot-bubble
              data-line-kind={showingPoke ? 'poke' : 'mood'}
              aria-live="off"
              className="animate-bubble-in break-words text-body font-semibold leading-snug text-cream"
            >
              {displayLine}
            </p>
          </div>

          <p className="mt-2 text-caption-sm text-muted">
            Tap the bot to poke it. It reacts to your day, live.
          </p>
        </div>
      </div>
    </section>
  );
}

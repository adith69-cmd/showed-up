import { useEffect, useState } from 'react';
import { deriveBotMood, type BotMood } from '../lib/botMoods';
import { getComebackStatus, resolveStartedOn } from '../lib/comeback';
import { selfMember } from '../lib/crew';
import { getLiveStats, useAppStore } from '../store/appStore';
import { useTodayKey } from './useTodayKey';

/**
 * Local wall clock that refreshes periodically (and when the tab wakes up) so
 * the waiting → impatient mood flip happens without a reload.
 */
export function useNow(intervalMs = 20000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const intervalId = window.setInterval(tick, intervalMs);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [intervalMs]);

  return now;
}

export type BotMoodState = {
  /** Mood to render: the dev override when set, otherwise the live derived mood. */
  mood: BotMood;
  /** Mood derived from today's real state (ignores any dev override). */
  liveMood: BotMood;
  /** Session-only dev override, when active. */
  forced: BotMood | null;
};

/**
 * Derives Pixel Bot's mood on every render from existing app state — never
 * stored, never gated by Roast Mode. The Profile dev controls can temporarily
 * force any of the 9 moods for previews and demos.
 */
export function useBotMood(): BotMoodState {
  const today = useTodayKey();
  const now = useNow();
  const profile = useAppStore((state) => state.profile);
  const crew = useAppStore((state) => state.crew);
  const checkIns = useAppStore((state) => state.checkIns);
  const graceUses = useAppStore((state) => state.graceUses);
  const forced = useAppStore((state) => state.devBotMood);

  let liveMood: BotMood = 'waiting';
  if (profile) {
    const selfId = selfMember(crew)?.id;
    const { streak, todayCheckIn } = getLiveStats(checkIns, today, {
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
    liveMood = deriveBotMood({
      todayCheckIn: todayCheckIn ?? null,
      now,
      showUpTime: profile.showUpTime,
      currentStreak: streak.current,
      consecutiveMisses: comeback.consecutiveMisses,
    });
  }

  return { mood: forced ?? liveMood, liveMood, forced };
}

import { formatTime12h } from './date';
import { effectiveNudgeMode, pickNudgeLine } from './roastCopy';
import type { NotificationKind, NotificationLogEntry } from './types';

/** Quiet hours: 10:00 PM (22:00) through 5:59 AM (05:59) local time. */
export const QUIET_START_HOUR = 22;
export const QUIET_END_HOUR = 6;

export type BrowserNotificationSupport = 'granted' | 'default' | 'denied' | 'unsupported';

export function getNotificationPermission(): BrowserNotificationSupport {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

/** True during local quiet hours (10:00 PM – 5:59 AM). */
export function isQuietHours(now: Date): boolean {
  const hour = now.getHours();
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR;
}

/** Parse "HH:MM" into minutes since midnight. */
export function parseMinutes(hhmm: string): number {
  const [rawHour, rawMinute] = hhmm.split(':').map(Number);
  const hour = Number.isFinite(rawHour) ? rawHour : 7;
  const minute = Number.isFinite(rawMinute) ? rawMinute : 0;
  return hour * 60 + minute;
}

export type EvaluateNotificationInput = {
  enabled: boolean;
  now: Date;
  today: string;
  showUpTime: string;
  checkedInToday: boolean;
  restToday: boolean;
  comebackPending: boolean;
  crewGoalHit: boolean;
  crewName?: string;
  roastMode: boolean;
  hypeUntil?: string;
  log: NotificationLogEntry[];
};

export type NotificationCandidate = {
  kind: NotificationKind;
  title: string;
  body: string;
};

/**
 * Decide whether an in-app / browser notification should fire right now.
 * Pure function — enforces:
 *  - quiet hours: 10:00 PM – 6:00 AM local (never fires)
 *  - max 1 non-comeback notification per local day
 *  - comeback (`return-after-miss`) bypasses the 1/day cap, max once per day
 *  - triggers: show-up time, +30min nudge, return-after-miss, crew goal hit
 */
export function evaluateNotification(
  input: EvaluateNotificationInput,
): NotificationCandidate | null {
  if (!input.enabled) return null;
  if (isQuietHours(input.now)) return null;

  const todayEntries = input.log.filter((entry) => entry.date === input.today);
  const alreadySent = (kind: NotificationKind) => todayEntries.some((entry) => entry.kind === kind);
  const nonComebackCountToday = todayEntries.filter((entry) => entry.kind !== 'comeback').length;
  const canSendRegular = nonComebackCountToday < 1;

  const nowMinutes = input.now.getHours() * 60 + input.now.getMinutes();
  const showUpMinutes = parseMinutes(input.showUpTime);
  const shortTime = formatTime12h(input.showUpTime);

  // 1. Return-after-miss comeback (exempt from 1/day cap, max once per day).
  if (
    input.comebackPending &&
    !input.checkedInToday &&
    !input.restToday &&
    nowMinutes >= showUpMinutes &&
    !alreadySent('comeback')
  ) {
    return {
      kind: 'comeback',
      title: 'Showed Up — Welcome back.',
      body: 'No guilt. Pick up here. Never miss twice, chat — today’s session is auto-shortened.',
    };
  }

  // Remaining triggers respect the strict max 1/day cap.
  if (!canSendRegular) return null;

  // 2. Crew goal hit (celebrate when the shared weekly bar fills).
  if (input.crewGoalHit && !alreadySent('crew_goal')) {
    const label = input.crewName ? `${input.crewName} hit the weekly goal.` : 'Crew hit the weekly goal.';
    return {
      kind: 'crew_goal',
      title: 'Showed Up — Certified W.',
      body: `${label} Every rep moved you forward.`,
    };
  }

  // 3. +30 min nudge (uses supportive / roast / 48h hype copy).
  if (
    !input.checkedInToday &&
    !input.restToday &&
    nowMinutes >= showUpMinutes + 30 &&
    nowMinutes < showUpMinutes + 180 &&
    !alreadySent('nudge_30m')
  ) {
    const mode = effectiveNudgeMode(input.roastMode, input.hypeUntil, input.now.getTime());
    const { body } = pickNudgeLine({
      mode,
      targetName: 'you',
      showUpTime: input.showUpTime,
      index: input.log.length,
    });
    return {
      kind: 'nudge_30m',
      title: mode === 'roast' ? 'Showed Up — Clock’s ticking.' : 'Showed Up — Still open.',
      body,
    };
  }

  // 4. Show-up time reminder (within the first 30 min window).
  if (
    !input.checkedInToday &&
    !input.restToday &&
    nowMinutes >= showUpMinutes &&
    nowMinutes < showUpMinutes + 30 &&
    !alreadySent('show_up')
  ) {
    return {
      kind: 'show_up',
      title: `Showed Up — It’s ${shortTime}.`,
      body: 'Tiny counts the same as Full. Ready to grab today’s checkmark?',
    };
  }

  return null;
}

/** Fire a browser Notification when permitted; returns true if displayed natively. */
export function showBrowserNotification(title: string, body: string): boolean {
  if (getNotificationPermission() !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      tag: 'showed-up-reminder',
    });
    return true;
  } catch {
    return false;
  }
}

export function notificationKindLabel(kind: NotificationKind): string {
  switch (kind) {
    case 'show_up':
      return 'Show-up reminder';
    case 'nudge_30m':
      return '+30m nudge';
    case 'comeback':
      return 'Comeback';
    case 'crew_goal':
      return 'Crew goal';
  }
}

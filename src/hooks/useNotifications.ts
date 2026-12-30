import { useEffect } from 'react';
import { getComebackStatus, resolveStartedOn } from '../lib/comeback';
import { countCrewWorkoutsInDates, currentWeekDates, selfMember } from '../lib/crew';
import { evaluateNotification, showBrowserNotification } from '../lib/notifications';
import { checkInsByDate } from '../lib/streak';
import { useAppStore } from '../store/appStore';
import { useTodayKey } from './useTodayKey';

/**
 * Schedules browser Notification API checks while the app tab is open.
 * Checks on mount, on state changes, and every 60s. Quiet hours (10 PM–6 AM)
 * and the max 1/day cap (except comeback) are enforced in `evaluateNotification`.
 */
export function useNotificationScheduler() {
  const today = useTodayKey();
  const profile = useAppStore((state) => state.profile);
  const crew = useAppStore((state) => state.crew);
  const checkIns = useAppStore((state) => state.checkIns);
  const graceUses = useAppStore((state) => state.graceUses);
  const simulatedCheckIns = useAppStore((state) => state.simulatedCheckIns);
  const enabled = useAppStore((state) => state.notificationsEnabled);
  const log = useAppStore((state) => state.notificationLog);
  const recordNotification = useAppStore((state) => state.recordNotification);

  useEffect(() => {
    if (!profile || !enabled) return;

    const checkAndFire = () => {
      const todayEntry = checkInsByDate(checkIns).get(today);
      const checkedInToday = !!todayEntry && todayEntry.tier !== 'rest';
      const restToday = todayEntry?.tier === 'rest';
      const selfId = selfMember(crew)?.id;
      const comeback = getComebackStatus({
        checkIns,
        graceUses,
        selfMemberId: selfId,
        startedOn: resolveStartedOn(profile.startedOn, checkIns, today),
        today,
      });
      const weeklyDone = crew
        ? countCrewWorkoutsInDates({
            crew,
            checkIns,
            simulatedCheckIns,
            dates: currentWeekDates(today),
          })
        : 0;
      const crewGoalHit = !!crew && crew.weeklyGoal > 0 && weeklyDone >= crew.weeklyGoal;

      const candidate = evaluateNotification({
        enabled,
        now: new Date(),
        today,
        showUpTime: profile.showUpTime,
        checkedInToday,
        restToday,
        comebackPending: comeback.comebackPending,
        crewGoalHit,
        crewName: crew?.name,
        roastMode: profile.roastMode,
        hypeUntil: profile.hypeUntil,
        log,
      });

      if (!candidate) return;
      showBrowserNotification(candidate.title, candidate.body);
      recordNotification(candidate, today);
    };

    checkAndFire();
    const id = window.setInterval(checkAndFire, 60_000);
    return () => window.clearInterval(id);
  }, [
    profile,
    crew,
    checkIns,
    graceUses,
    simulatedCheckIns,
    enabled,
    log,
    today,
    recordNotification,
  ]);
}

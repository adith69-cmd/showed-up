import { useEffect, useState } from 'react';
import { millisecondsUntilNextDay, todayKey } from '../lib/date';

/**
 * Returns today's local date key and refreshes it at local midnight (and when
 * the tab regains focus), so an app left open across midnight doesn't go stale.
 */
export function useTodayKey(): string {
  const [key, setKey] = useState<string>(() => todayKey());

  useEffect(() => {
    let timeoutId: number;

    const sync = () => setKey(todayKey());

    const scheduleMidnight = () => {
      timeoutId = window.setTimeout(() => {
        sync();
        scheduleMidnight();
      }, millisecondsUntilNextDay());
    };

    scheduleMidnight();
    const intervalId = window.setInterval(sync, 30000);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return key;
}

// S4-09: today's local date (YYYY-MM-DD). It updates when the app comes back to the
// foreground, and `refresh()` re-reads it on demand (e.g. right before a save),
// so a new day is noticed without a midnight timer.
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { localToday } from '@/features/health/health-routes';

export function useToday(): [today: string, refresh: () => void] {
  const [today, setToday] = useState(() => localToday());
  const refresh = useCallback(() => setToday(localToday()), []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  return [today, refresh];
}

import { useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './components/Shell';
import { useNotificationScheduler } from './hooks/useNotifications';
import { useTodayKey } from './hooks/useTodayKey';
import { CrewPage } from './pages/CrewPage';
import { FeedPage } from './pages/FeedPage';
import { HomePage } from './pages/HomePage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProfilePage } from './pages/ProfilePage';
import { RecapPage } from './pages/RecapPage';
import { SessionIndexRedirect, SessionPage } from './pages/SessionPage';
import { TrainPage } from './pages/TrainPage';
import { useAppStore } from './store/appStore';

/**
 * First run goes straight into onboarding; everything else needs a saved profile.
 * Also keeps the persisted streak summary in sync with today's date, no matter
 * which screen the app is opened on (or if it stays open across midnight).
 */
function RequireProfile({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(() => useAppStore.persist.hasHydrated());
  const hasProfile = useAppStore((state) => state.profile !== null);
  const refreshStreak = useAppStore((state) => state.refreshStreak);
  const today = useTodayKey();

  useNotificationScheduler();

  useEffect(() => {
    const unsub = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    if (useAppStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);

  useEffect(() => {
    if (hasProfile) refreshStreak();
  }, [hasProfile, today, refreshStreak]);

  if (!hydrated) {
    return (
      <div
        className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-center"
        role="status"
        aria-live="polite"
      >
        <span
          aria-hidden="true"
          className="h-8 w-8 animate-spin rounded-full border-2 border-lime/25 border-t-lime"
        />
        <p className="text-caption font-semibold text-muted">Loading your receipts…</p>
      </div>
    );
  }

  if (!hasProfile) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell>
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route
            path="/"
            element={
              <RequireProfile>
                <HomePage />
              </RequireProfile>
            }
          />
          <Route
            path="/session"
            element={
              <RequireProfile>
                <SessionIndexRedirect />
              </RequireProfile>
            }
          />
          <Route
            path="/session/:tier"
            element={
              <RequireProfile>
                <SessionPage />
              </RequireProfile>
            }
          />
          <Route
            path="/train"
            element={
              <RequireProfile>
                <TrainPage />
              </RequireProfile>
            }
          />
          <Route
            path="/feed"
            element={
              <RequireProfile>
                <FeedPage />
              </RequireProfile>
            }
          />
          <Route
            path="/crew"
            element={
              <RequireProfile>
                <CrewPage />
              </RequireProfile>
            }
          />
          <Route
            path="/recap"
            element={
              <RequireProfile>
                <RecapPage />
              </RequireProfile>
            }
          />
          <Route
            path="/profile"
            element={
              <RequireProfile>
                <ProfilePage />
              </RequireProfile>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </BrowserRouter>
  );
}

// S4-09: shared code for the spoons route: one SpoonStore per signed-in account.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { AppButton } from '@/components/app-button';
import type { Appearance } from '@/features/settings/appearance';
import type { SpoonStore } from './contracts';
import { createSampleSpoonStore } from './sample-spoon-store';

// ---- Creating the store for one signed-in user ----
export async function loadSpoonStore(userId: string): Promise<SpoonStore> {
  const mode = process.env.EXPO_PUBLIC_AUTH_MODE ?? 'demo';
  // Demo accounts get a fresh in-memory store with fabricated data only.
  if (mode !== 'supabase') return createSampleSpoonStore({ fixture: 'previous' }).store;
  // Real accounts: this user's Supabase records only (S4-02). Loaded only here,
  // like the health store, so demo mode never loads Supabase.
  const [{ supabase }, { createSupabaseSpoonStore }] = await Promise.all([
    import('@/lib/supabase'),
    import('./supabase-spoon-store'),
  ]);
  return createSupabaseSpoonStore(supabase, userId);
}

// ---- One store per signed-in user ----
type StoreState =
  | { status: 'signedOut' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; store: SpoonStore; userId: string };

type SpoonStoreValue = StoreState & { retry: () => void };

const SpoonStoreContext = createContext<SpoonStoreValue | null>(null);

/** Creates a new store whenever the signed-in user changes, so one account's spoons never show for another. */
export function SpoonStoreProvider({ userId, createStore, children }: {
  userId: string | null;
  createStore: (userId: string) => Promise<SpoonStore>;
  children: ReactNode;
}) {
  const [state, setState] = useState<StoreState>({ status: userId ? 'loading' : 'signedOut' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) {
      setState({ status: 'signedOut' });
      return;
    }
    let active = true;
    setState({ status: 'loading' });
    createStore(userId).then(
      (store) => { if (active) setState({ status: 'ready', store, userId }); },
      () => { if (active) setState({ status: 'error' }); },
    );
    return () => { active = false; };
  }, [userId, createStore, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // Right after the user changes, the old store is still in state until the effect runs. Never hand it out.
  const current: StoreState =
    state.status === 'ready' && state.userId !== userId ? { status: userId ? 'loading' : 'signedOut' } : state;

  return <SpoonStoreContext.Provider value={{ ...current, retry }}>{children}</SpoonStoreContext.Provider>;
}

export function useSpoonStore(): SpoonStoreValue {
  const value = useContext(SpoonStoreContext);
  if (!value) throw new Error('useSpoonStore() must be used inside <SpoonStoreProvider>.');
  return value;
}

/** Shows loading / error + retry until the user's store is ready, then renders children with it. */
export function RequireSpoonStore({ appearance, children }: {
  appearance: Appearance;
  children: (store: SpoonStore, userId: string) => ReactNode;
}) {
  const spoons = useSpoonStore();
  const text = { color: appearance.colors.text, fontSize: 16 * appearance.fontScale };
  if (spoons.status === 'ready') return <>{children(spoons.store, spoons.userId)}</>;
  if (spoons.status === 'error') {
    return (
      <View>
        <Text accessibilityRole="alert" style={text}>We couldn’t open your spoons.</Text>
        <AppButton appearance={appearance} label="Try again" onPress={spoons.retry} />
      </View>
    );
  }
  if (spoons.status === 'signedOut') return <Text style={text}>Sign in to see your spoons.</Text>;
  return (
    <View>
      <ActivityIndicator accessibilityLabel="Loading your spoons" />
      <Text accessibilityLiveRegion="polite" style={text}>Loading…</Text>
    </View>
  );
}

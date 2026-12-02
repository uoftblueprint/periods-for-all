import { useState } from 'react';
import { Stack } from 'expo-router';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useHighContrast } from '@/hooks/use-high-contrast';
import { getAppearance } from '@/features/settings/appearance';
import { useSettings } from '@/features/settings/settings-provider';
import type { SpoonDay } from '@/features/spoons/contracts';
import { SpoonOverview } from '@/features/spoons/spoon-overview';

export default function SpoonPreview() {
  const { settings } = useSettings();
  const deviceScheme = useColorScheme();
  const highContrast = useHighContrast();
  const appearance = getAppearance(settings, deviceScheme, highContrast);
  const [day, setDay] = useState<SpoonDay>({
    date: '2023-06-01',
    startingEnergy: null,
    balance: null,
    revision: 1,
    tasks: [],
    effects: [],
  });

  return <>
    <Stack.Screen options={{
      headerStyle: { backgroundColor: appearance.colors.background },
      headerTintColor: appearance.colors.text,
      contentStyle: { backgroundColor: appearance.colors.background },
    }} />
    <SpoonOverview appearance={appearance} day={day} onSaveStartingEnergy={async amount => {
    setDay(previous => ({ ...previous, startingEnergy: amount, balance: amount, revision: previous.revision + 1 }));
    }} />
  </>;
}

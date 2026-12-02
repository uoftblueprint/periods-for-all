import { Colors, DarkHighContrastColors, FontScale } from '@/constants/theme';
import type { ColorSchemeName } from 'react-native';
import type { Settings } from '@/foundation/contracts';

export type Appearance = {
  colors: (typeof Colors)[Settings['colorScheme']];
  fontScale: number;
  reduceMotion: boolean;
};

export function getAppearance(settings: Settings, deviceScheme?: ColorSchemeName, increasedContrast = false): Appearance {
  const dark = deviceScheme === 'dark' || settings.colorScheme === 'dark';
  const highContrast = increasedContrast || settings.colorScheme === 'highContrast';
  const colors = highContrast
    ? (dark ? DarkHighContrastColors : Colors.highContrast)
    : (dark ? Colors.dark : Colors.light);
  return {
    colors,
    fontScale: FontScale[settings.textSize],
    reduceMotion: settings.reduceMotion,
  };
}

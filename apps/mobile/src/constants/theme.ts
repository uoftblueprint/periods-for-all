/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

import type { Settings } from '@/foundation/contracts';

type Palette = Readonly<
  Record<'text' | 'background' | 'backgroundElement' | 'backgroundSelected' | 'textSecondary', string>
>;

// not const so light and dark palettes share one type.
export const Colors: Readonly<Record<Settings['colorScheme'], Palette>> = {
  light: {
    text: '#000000',
    background: '#FCFBF8',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
  highContrast: {
    // temporary high-contrast palette for internal preview.
    text: '#000000',
    background: '#FFFFFF',
    backgroundElement: '#E6E6E6',
    backgroundSelected: '#86def0ff',
    textSecondary: '#1A1A1A',
  },
};

export const OnboardingColors = {
  brand: '#A90D02',
  brandPressed: '#7D1912',
  brandSoft: '#FEE4E2',
  border: '#F2EADE',
  inactiveTrack: '#E4E4E2',
  progressInactive: '#B9AB95',
  white: '#FFFFFF',
  darkPreview: '#25251F',
  darkPreviewSurface: '#91918C',
} as const;

export const OnboardingFonts = {
  regular: 'AtkinsonHyperlegible_400Regular',
  bold: 'AtkinsonHyperlegible_700Bold',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/**
 * S5-01: Figma's brand accents for the light theme (selected tab, today's day). Dark and high
 * contrast keep their own palette, which is already checked for contrast.
 */
export function getAccentColors(colors: Palette) {
  const light = colors === Colors.light;
  return {
    /** Selected or current item: icon, label and border. */
    accent: light ? OnboardingColors.brand : colors.text,
    /** Fill behind the current day. */
    accentFill: light ? OnboardingColors.brandSoft : colors.backgroundSelected,
    /** Fill behind a selected tab and the other days. */
    surface: light ? OnboardingColors.border : colors.backgroundElement,
    divider: light ? OnboardingColors.border : colors.backgroundSelected,
  };
}

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

// multiplier for font sizes and line heights.
export const FontScale: Readonly<Record<Settings['textSize'], number>> = {
  standard: 1,
  large: 1.25,
  extraLarge: 1.5,
  largest: 1.75,
};

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

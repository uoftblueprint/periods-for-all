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

/**
 * S4-08: shared control sizes, in points before text scaling. Labels are scaled only by the
 * text size setting (appearance.fontScale), never again here, so the Large default applies once.
 */
export const ControlSize = {
  /** Action buttons (Continue, Try again, Done…). */
  buttonMinHeight: 56,
  /** Choice chips (symptoms, "No symptoms"…). */
  chipMinHeight: 48,
  /** Smallest tap area for anything pressable, including icon and text-only buttons. */
  minTouchTarget: 48,
  paddingHorizontal: Spacing.four,
  /** Chips sit several to a row, so they use less side padding. */
  chipPaddingHorizontal: Spacing.three,
  paddingVertical: 12,
  /** Pill shape, as in the Figma buttons. */
  radius: 999,
  /** Label size before fontScale: 20pt at the Large default. */
  labelSize: 16,
  borderWidth: 1,
  /** A selected choice also shows a ✓, so selection never relies on colour alone. */
  selectedBorderWidth: 3,
  /** Keyboard focus ring, drawn outside the border so it never hides the selected state. */
  focusOutlineWidth: 3,
  focusOutlineOffset: 2,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

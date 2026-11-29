import type { Appearance } from '@/features/settings/appearance';
import { OnboardingColors } from '@/constants/theme';

export type TaskUIColors = {
  surface: string;
  field: string;
  text: string;
  secondaryText: string;
  border: string;
  selectedBorder: string;
  selectedFill: string;
  error: string;
  disabled: string;
};

export function getTaskUIColors(appearance: Appearance): TaskUIColors {
  const highContrast = appearance.colors.background === '#FFFFFF';
  const dark = appearance.colors.background === '#000000';
  return {
    surface: appearance.colors.background,
    field: highContrast || dark ? appearance.colors.backgroundElement : '#F9F4EC',
    text: highContrast || dark ? appearance.colors.text : '#31281B',
    secondaryText: highContrast || dark ? appearance.colors.textSecondary : '#5A482F',
    border: highContrast ? appearance.colors.text : (dark ? '#666666' : OnboardingColors.border),
    selectedBorder: highContrast ? appearance.colors.text : (dark ? '#FFFFFF' : OnboardingColors.brand),
    selectedFill: highContrast || dark ? appearance.colors.backgroundSelected : OnboardingColors.brandSoft,
    error: dark ? '#FF8A84' : '#A90D02',
    disabled: dark ? '#777777' : '#8A8174',
  };
}

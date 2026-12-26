import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { OnboardingFonts } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import { getTaskUIColors } from './task-ui-colors';

const tabs = [
  { label: 'Home', href: '/home', icon: require('@/assets/images/spoons/home.svg') },
  { label: 'Calendar', href: '/calendar', icon: require('@/assets/images/spoons/calendar.svg') },
  { label: 'Period', href: '/period-edit', icon: require('@/assets/images/spoons/period.svg') },
  { label: 'Spoons', href: '/spoons', icon: require('@/assets/images/spoons/tab-spoon.svg') },
] as const;

export function SpoonNavigation({ appearance, disabled, onTop }: {
  appearance: Appearance; disabled: boolean; onTop: () => void;
}) {
  const colors = getTaskUIColors(appearance);
  return (
    <View style={{ backgroundColor: colors.surface, paddingVertical: 8, borderTopWidth: 1, borderColor: colors.border }}>
      <View style={{ width: '100%', maxWidth: 520 * appearance.fontScale, alignSelf: 'center', flexDirection: 'row',
        flexWrap: 'wrap', justifyContent: 'space-evenly', rowGap: 4 }}>
        {tabs.map(({ label, href, icon }) => {
          const active = href === '/spoons';
          const color = active ? colors.selectedBorder : colors.secondaryText;
          return (
            <Pressable key={href} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: active, disabled }}
              disabled={disabled} onPress={() => {
                if (active) onTop();
                else if (href === '/home') router.dismissTo(href);
                else router.navigate(href);
              }}
              style={{ alignItems: 'center', minWidth: 56 * appearance.fontScale, minHeight: 52, padding: 4, gap: 2,
                backgroundColor: active ? colors.field : colors.surface, borderRadius: 8,
                borderWidth: 1, borderColor: active ? colors.border : 'transparent' }}>
              <Image accessible={false} source={icon} tintColor={color} style={{ width: 24, height: 24 }} />
              <Text style={{ color, fontFamily: active ? OnboardingFonts.bold : OnboardingFonts.regular,
                fontSize: 14 * appearance.fontScale }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

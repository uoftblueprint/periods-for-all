// S5-01: the one bottom tab bar for the signed-in app. The root layout shows it on the tab
// screens below, so each screen doesn't build its own. Spoons joins the list once its route
// (S4-09, #121) is on main.
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, OnboardingColors, Spacing } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';

export const APP_TABS = [
  { label: 'Home', href: '/home', icon: require('@/assets/images/tabs/home.svg') },
  { label: 'Calendar', href: '/calendar', icon: require('@/assets/images/tabs/calendar.svg') },
  { label: 'Period', href: '/period-edit', icon: require('@/assets/images/tabs/period.svg') },
] as const satisfies readonly { label: string; href: Href; icon: number }[];

/** True on the screens that show the tab bar (not on pushed flows like the daily log). */
export function showsTabBar(pathname: string): boolean {
  return APP_TABS.some((tab) => tab.href === pathname);
}

/** Smallest tap area; becomes S4-08's ControlSize.minTouchTarget once that merges. */
const MIN_TAP_SIZE = 48;

/** Figma: the active tab is brand red on a beige pill. Dark and high contrast keep their own palette. */
function tabColors(colors: Appearance['colors']) {
  const light = colors === Colors.light;
  return {
    active: light ? OnboardingColors.brand : colors.text,
    activeFill: light ? OnboardingColors.border : colors.backgroundSelected,
    inactive: colors.textSecondary,
    divider: light ? OnboardingColors.border : colors.backgroundSelected,
  };
}

export function AppTabBar({ pathname, appearance }: { pathname: string; appearance: Appearance }) {
  const { colors, fontScale } = appearance;
  const tint = tabColors(colors);
  return (
    <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.background, borderTopWidth: 1, borderColor: tint.divider }}>
      {/* Centred as a group on phone and iPad, as in Figma; wraps at large text instead of cutting labels off. */}
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: Spacing.four, rowGap: Spacing.one, padding: Spacing.two }}
      >
        {APP_TABS.map(({ label, href, icon }) => {
          const active = href === pathname;
          const color = active ? tint.active : tint.inactive;
          return (
            <Pressable
              key={href}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (active) return;
                // Home is the start of the stack, so go back to it instead of stacking another copy.
                if (href === '/home') router.dismissTo(href);
                else router.navigate(href);
              }}
              style={{
                minWidth: MIN_TAP_SIZE * fontScale,
                minHeight: MIN_TAP_SIZE,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: Spacing.two,
                borderRadius: Spacing.two,
                // The active tab is bold and filled, so it never relies on colour alone.
                backgroundColor: active ? tint.activeFill : 'transparent',
              }}
            >
              <Image accessible={false} source={icon} tintColor={color} style={{ width: 24, height: 24 }} />
              <Text style={{ color, fontSize: 14 * fontScale, fontWeight: active ? '700' : '400' }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

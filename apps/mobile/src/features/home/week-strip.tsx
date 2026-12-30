// S5-01: Home's week strip (Figma "Home Page - Action Based"). Shows logged period days for
// this week and marks today. Predicted days, reminders and spoon tasks join it once that data exists.
import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Image, Text, View } from 'react-native';
import { AppButton } from '@/components/app-button';
import { Spacing, getAccentColors } from '@/constants/theme';
import { WEEKDAY_NAMES, describeDate, parseDate } from '@/features/calendar/calendar-dates';
import { localToday, useLoad, type HealthStore, type LocalDate } from '@/features/health/health-routes';
import type { Appearance } from '@/features/settings/appearance';
import { weekOf } from './week-dates';

const PERIOD_DROP = require('@/assets/images/calendar-period-drop.png');

export function WeekStrip({ today, periodDates, appearance }: {
  today: LocalDate;
  periodDates: readonly LocalDate[];
  appearance: Appearance;
}) {
  const { colors, fontScale } = appearance;
  const tint = getAccentColors(colors);
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.one }}>
      {weekOf(today).map((date, index) => {
        const isToday = date === today;
        const isPeriod = periodDates.includes(date);
        const parsed = parseDate(date);
        const label = [parsed && describeDate(parsed), isToday && 'today', isPeriod && 'period day'].filter(Boolean).join(', ');
        return (
          <View key={date} accessible accessibilityLabel={label} style={{ flex: 1, alignItems: 'center', gap: Spacing.one }}>
            <Text style={{ color: isToday ? tint.accent : colors.text, fontSize: 14 * fontScale, fontWeight: isToday ? '700' : '400' }}>
              {WEEKDAY_NAMES[index][0]}
            </Text>
            {/* The small pointer above today, as in Figma. */}
            <View style={{
              width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 6,
              borderLeftColor: 'transparent', borderRightColor: 'transparent',
              borderTopColor: isToday ? tint.accent : 'transparent',
            }} />
            <View style={{
              alignSelf: 'stretch', alignItems: 'center', minHeight: 64, paddingVertical: Spacing.one,
              borderRadius: Spacing.two, borderWidth: isToday ? 2 : 1,
              borderColor: isToday ? tint.accent : tint.divider,
              backgroundColor: isToday ? tint.accentFill : tint.surface,
            }}>
              {isPeriod && <Image accessible={false} source={PERIOD_DROP} style={{ width: 20, height: 20 }} />}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Loads this week's period days for the signed-in user and shows the strip with Edit Calendar. */
export function HomeWeek({ store, appearance }: { store: HealthStore; appearance: Appearance }) {
  const [today] = useState(localToday);
  const week = weekOf(today);
  const [refresh, setRefresh] = useState(0);
  const text = { color: appearance.colors.text, fontSize: 16 * appearance.fontScale };

  // Coming back from the calendar or period editor reloads the marks. The first focus is the
  // initial load, which useLoad already does.
  const focusedBefore = useRef(false);
  useFocusEffect(useCallback(() => {
    if (focusedBefore.current) setRefresh((n) => n + 1);
    focusedBefore.current = true;
  }, []));

  const periodDays = useLoad(`${week[0]}|${refresh}`, () => store.getPeriodDays(week[0], week[6]));

  return (
    <View style={{ gap: Spacing.three }}>
      {periodDays.status === 'error' ? (
        // Never show an empty week for a failed load: it would look like deleted data.
        <View style={{ gap: Spacing.two }}>
          <Text accessibilityRole="alert" style={text}>We couldn’t load this week.</Text>
          <AppButton appearance={appearance} label="Try again" onPress={periodDays.retry} />
        </View>
      ) : periodDays.status === 'loading' ? (
        <Text accessibilityLiveRegion="polite" style={text}>Loading this week…</Text>
      ) : (
        <WeekStrip today={today} periodDates={periodDays.data} appearance={appearance} />
      )}
      <AppButton appearance={appearance} label="Edit Calendar" onPress={() => router.navigate('/calendar')} />
    </View>
  );
}

import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Colors, OnboardingColors, Spacing } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import {
  MONTH_NAMES, WEEKDAY_NAMES, addDays, addMonths, buildMonthDisplayGrid, describeDate, formatDate, formatMonth,
  monthTitle, parseDate, parseMonth,
} from './calendar-dates';

export type MonthCalendarProps = {
  month: string; // YYYY-MM, e.g. '2026-10'
  selectedDate: string | null; // YYYY-MM-DD
  today: string; // supplied for reproducible previews/tests
  periodDates: string[]; // explicit dates to mark, not predictions
  onSelectDate: (date: string) => void;
  onChangeMonth: (month: string) => void;
  onEditPeriodDates: () => void;
  appearance: Appearance;
  children?: ReactNode;
};

const ACCENT = OnboardingColors.brand;
const PERIOD_BAR_COLOR = '#F8453E';
const PERIOD_BAR_HEIGHT = 14.667;
const PERIOD_CAP_RADIUS = PERIOD_BAR_HEIGHT / 2;
const PERIOD_DROP_SIZE = 10.667;
const ON_ACCENT = OnboardingColors.white;

/**
 * Month grid that only displays the dates it is given and reports taps through callbacks.
 * It never saves, selects or predicts anything on its own.
 */
export function MonthCalendar(props: MonthCalendarProps) {
  const { colors, fontScale } = props.appearance;
  const { width, height, fontScale: systemScale } = useWindowDimensions();
  const wide = width >= 768;
  const sideBySide = width >= 900 && width > height && fontScale * systemScale <= 1.35;
  const light = colors === Colors.light;
  const borderColor = light ? OnboardingColors.border : colors.backgroundSelected;
  const cellBorder = { borderColor, borderBottomWidth: 1, borderRightWidth: 1 };
  const cellHeight = wide ? 88 : 72;
  const detailsOpen = Boolean(props.children);
  const current = parseMonth(props.month);
  const today = parseDate(props.today) ? props.today : null;
  const periodDates = new Set(props.periodDates.filter((date) => parseDate(date) !== null));

  // Invalid input fails safely instead of drawing a misleading month.
  if (!current) {
    return (
      <Text accessibilityRole="alert" style={{ color: colors.text, fontSize: 16 * fontScale }}>
        This month can&apos;t be shown.
      </Text>
    );
  }

  const textStyle = (size: number) => ({ color: colors.text, fontSize: size * fontScale });
  const goToMonth = (delta: number) => props.onChangeMonth(formatMonth(addMonths(current, delta)));
  const goToToday = () => {
    if (!today) return;
    props.onChangeMonth(today.slice(0, 7));
    props.onSelectDate(today);
  };

  return (
    <View style={{ flex: 1, backgroundColor: light ? '#FAF8F5' : colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: Spacing.four, paddingVertical: Spacing.two, gap: Spacing.two }}>
        <HeaderButton label="Today" accessibilityLabel="Go to today" disabled={!today} onPress={goToToday} appearance={props.appearance} />
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <HeaderButton label="‹" accessibilityLabel="Previous month" onPress={() => goToMonth(-1)} appearance={props.appearance} />
          <HeaderButton label="›" accessibilityLabel="Next month" onPress={() => goToMonth(1)} appearance={props.appearance} />
        </View>
      </View>

      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }} aria-hidden={detailsOpen} pointerEvents={detailsOpen ? 'none' : 'auto'}>
          <ScrollView key={props.month} contentContainerStyle={{
            paddingHorizontal: wide ? Spacing.five : Spacing.three, paddingBottom: Spacing.three,
            flexDirection: sideBySide ? 'row' : 'column', gap: Spacing.four,
          }}>
            {[current, addMonths(current, 1)].map((value, index) => (
              <View key={formatMonth(value)} style={sideBySide ? { flex: 1 } : undefined}>
                <Text accessibilityRole="header" accessibilityLabel={monthTitle(value)}
                  style={[textStyle(index === 1 && !sideBySide ? 18 : 24), { fontWeight: '700', marginBottom: Spacing.two }]}>
                  {MONTH_NAMES[value.month - 1]}
                </Text>
                <View style={{ flexDirection: 'row' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                  {WEEKDAY_NAMES.map((day) => (
                    <Text key={day} style={[textStyle(11), { flex: 1, textAlign: 'center', color: colors.textSecondary }]}>
                      {day.slice(0, wide ? 3 : 1).toUpperCase()}
                    </Text>
                  ))}
                </View>
                <View style={{ borderTopWidth: 1, borderLeftWidth: 1, borderColor }}>
                  {buildMonthDisplayGrid(value).map((week) => (
                    <View key={week[0]} style={{ flexDirection: 'row' }}>
                      {week.map((date) => date.slice(0, 7) === formatMonth(value) ? (
                        <DayCell key={date} date={date} isToday={date === today} isSelected={date === props.selectedDate}
                          periodDates={periodDates} onPress={() => props.onSelectDate(date)} appearance={props.appearance}
                          cellStyle={[cellBorder, { minHeight: cellHeight }]} />
                      ) : (
                        <Text key={date} aria-hidden style={[cellBorder, textStyle(13), {
                          flex: 1, textAlign: 'center', paddingTop: Spacing.two, color: colors.textSecondary,
                        }]}>{Number(date.slice(-2))}</Text>
                      ))}
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
          <Pressable accessibilityRole="button" onPress={props.onEditPeriodDates}
            style={{ alignSelf: wide ? 'flex-end' : 'stretch', margin: Spacing.four, marginTop: Spacing.two,
              backgroundColor: ACCENT, borderRadius: 999, minHeight: 44, padding: Spacing.two,
              paddingHorizontal: Spacing.four, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: ON_ACCENT, fontSize: 16 * fontScale, fontWeight: '600', textAlign: 'center' }}>
              Edit Period Dates
            </Text>
          </Pressable>
        </View>
        {detailsOpen && <View pointerEvents="box-none" accessibilityViewIsModal
          style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', alignItems: 'center' }]}>
          {props.children}
        </View>}
      </View>
    </View>
  );
}

type HeaderButtonProps = {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  appearance: Appearance;
};

function HeaderButton({ label, accessibilityLabel, onPress, disabled = false, appearance }: HeaderButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minWidth: 44, minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: 999,
        alignItems: 'center', justifyContent: 'center', backgroundColor: appearance.colors.backgroundElement,
        opacity: disabled ? 0.5 : 1,
      }}>
      <Text style={{ color: appearance.colors.text, fontSize: 16 * appearance.fontScale }}>{label}</Text>
    </Pressable>
  );
}

type DayCellProps = {
  date: string;
  isToday: boolean;
  isSelected: boolean;
  periodDates: Set<string>;
  onPress: () => void;
  appearance: Appearance;
  cellStyle: StyleProp<ViewStyle>;
};

function DayCell({ date, isToday, isSelected, periodDates, onPress, appearance, cellStyle }: DayCellProps) {
  const parts = parseDate(date)!;
  const { colors, fontScale } = appearance;
  const isPeriod = periodDates.has(date);
  // Round the bar's ends so a run of period days reads as one connected stretch.
  // Check the real neighbouring dates, so a period continuing into the next/previous month isn't cut off.
  const prev = addDays(parts, -1);
  const next = addDays(parts, 1);
  const startsBar = isPeriod && !periodDates.has(formatDate(prev, prev.day));
  const endsBar = isPeriod && !periodDates.has(formatDate(next, next.day));
  // Capped so the circle doesn't outgrow its column at the largest text sizes.
  const circleSize = Math.min(32 * fontScale, 40);
  // The dark-red outline is too faint on a black background, so dark mode uses the lighter red.
  const outlineColor = colors === Colors.dark ? '#F84244' : ACCENT;

  const label = [describeDate(parts), isToday && 'today', isSelected && 'selected', isPeriod && 'period day']
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={[{ flex: 1, alignItems: 'center', paddingVertical: Spacing.one }, cellStyle]}>
      {isSelected && (
        // Drawn as an overlay (not a cell border) so the period bar stays continuous between days.
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderWidth: 2,
            borderRadius: 8, borderColor: outlineColor, backgroundColor: colors === Colors.light ? '#FDF0ED' : undefined }}
        />
      )}
      <View
        style={{
          width: circleSize, maxWidth: '100%', aspectRatio: 1, borderRadius: circleSize / 2,
          alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? ACCENT : 'transparent',
        }}>
        <Text style={{ color: isToday ? ON_ACCENT : colors.text, fontSize: 14 * fontScale, fontWeight: isSelected || isToday ? '700' : '400' }}>
          {parts.day}
        </Text>
      </View>
      <View
        style={{
          alignSelf: 'stretch', height: PERIOD_BAR_HEIGHT, justifyContent: 'center', paddingLeft: 4,
          backgroundColor: isPeriod ? PERIOD_BAR_COLOR : 'transparent',
          marginLeft: startsBar ? 8 : 0, marginRight: endsBar ? 8 : 0,
          borderTopLeftRadius: startsBar ? PERIOD_CAP_RADIUS : 0,
          borderBottomLeftRadius: startsBar ? PERIOD_CAP_RADIUS : 0,
          borderTopRightRadius: endsBar ? PERIOD_CAP_RADIUS : 0,
          borderBottomRightRadius: endsBar ? PERIOD_CAP_RADIUS : 0,
        }}>
        {startsBar && <Image
          accessible={false}
          contentFit="contain"
          source={require('@/assets/images/calendar-period-start-drop.svg')}
          style={{ width: PERIOD_DROP_SIZE, height: PERIOD_DROP_SIZE }}
          testID="period-start-drop"
        />}
      </View>
    </Pressable>
  );
}

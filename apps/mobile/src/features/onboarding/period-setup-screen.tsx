import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
  useFonts,
} from '@expo-google-fonts/atkinson-hyperlegible';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { OnboardingColors, OnboardingFonts, Spacing } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import {
  addMonths, buildMonthGrid, monthTitle, parseDate, parseMonth, type YearMonth,
} from '@/features/calendar/calendar-dates';

import type { PeriodSetup } from '@/features/health/contracts';
export type { PeriodSetup };

const periodDrop = require('../../../assets/onboarding/period-drop.png');

export const defaultPeriodSetup: PeriodSetup = {
  lastPeriodStart: null, cycleLength: null, periodLength: null, step: 'intro',
};

/** Props for the period setup onboarding flow. */
export type PeriodSetupScreenProps = {
  initialValue: PeriodSetup;
  today: string;
  appearance: Appearance;
  onSave: (next: PeriodSetup) => Promise<void>;
  onFinish: () => void;
  onExit: () => void;
};

// Ordered flow: intro → lastPeriod → cycle → length → complete.
const steps = ['intro', 'lastPeriod', 'cycle', 'length'] as const;
type Step = (typeof steps)[number];

// Headers shown on each question screen (intro has its own layout).
const STEP_INFO: Partial<Record<Step, { number: number; title: string }>> = {
  lastPeriod: { number: 1, title: 'Last Period' },
  cycle: { number: 2, title: 'Cycle Length' },
  length: { number: 3, title: 'Period Length' },
};

// Returns the next step, or 'complete' after the last question.
function nextStep(s: Step): Step | 'complete' {
  const i = steps.indexOf(s);
  return i < steps.length - 1 ? steps[i + 1] : 'complete';
}

// Returns the previous step, or null if already at intro.
function prevStep(s: Step): Step | null {
  const i = steps.indexOf(s);
  return i > 0 ? steps[i - 1] : null;
}

const CYCLE_RANGE = Array.from({ length: 25 }, (_, i) => i + 21); // 21–45 days
const PERIOD_RANGE = Array.from({ length: 12 }, (_, i) => i + 1); // 1–12 days
const WEEKDAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
// Light pink behind the chosen date (Figma, Last Period frame).
const CHOSEN_DATE_PINK = '#F9E1DF';

// Wheel picker sizing constants.
const ITEM_HEIGHT = 44; // keeps each row a full-size tap target
const VISIBLE_COUNT = 7;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT;
// Padding so the first/last item can be scrolled to the center.
const PICKER_PAD = ITEM_HEIGHT * Math.floor(VISIBLE_COUNT / 2);

/**
 * Period-setup onboarding flow: intro, last period date, cycle length, period length.
 * Saves each step via onSave before advancing. Resumes from initialValue.step.
 */
export function PeriodSetupScreen({
  initialValue, today, appearance, onSave, onFinish, onExit,
}: PeriodSetupScreenProps) {
  const { colors, fontScale } = appearance;
  const [draft, setDraft] = useState<PeriodSetup>(initialValue);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Ref prevents double-submit while an async save is in flight.
  const saveInFlight = useRef(false);
  // Same font as display setup. Until it loads, use the system font (never Times).
  const [fontsLoaded] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const regular = fontsLoaded ? OnboardingFonts.regular : undefined;
  const bold = fontsLoaded ? OnboardingFonts.bold : undefined;

  // If resumed at 'complete', the user already finished — redirect out.
  const isComplete = draft.step === 'complete';
  useEffect(() => { if (isComplete) onFinish(); }, [isComplete, onFinish]);
  if (isComplete) return null;

  const step = draft.step as Step;
  const info = STEP_INFO[step];
  // Question index for progress dots (0-based, -1 for intro).
  const questionIndex = step === 'lastPeriod' ? 0 : step === 'cycle' ? 1 : step === 'length' ? 2 : -1;

  // Persist the next state, then advance. On failure, keep the page with an error.
  async function save(next: PeriodSetup) {
    if (saveInFlight.current) return;
    saveInFlight.current = true;
    setSaving(true);
    setError(null);
    try {
      await onSave(next);
      setDraft(next);
    } catch {
      setError('Could not save. Please try again.');
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  }

  // Continue saves the current answer and advances.
  function handleContinue() {
    save({ ...draft, step: nextStep(step) });
  }

  // Skip clears the current answer to null and advances.
  // On intro, skip finishes setup with whatever answers exist.
  function handleSkip() {
    if (step === 'intro') {
      save({ ...draft, step: 'complete' });
      return;
    }
    const cleared = { ...draft };
    if (step === 'lastPeriod') cleared.lastPeriodStart = null;
    if (step === 'cycle') cleared.cycleLength = null;
    if (step === 'length') cleared.periodLength = null;
    save({ ...cleared, step: nextStep(step) });
  }

  // Back returns one step without discarding answers. Intro back exits.
  function handleBack() {
    if (step === 'intro') { onExit(); return; }
    const ps = prevStep(step);
    if (ps) setDraft({ ...draft, step: ps });
  }

  const isLast = step === 'length';
  // Disable Continue until user explicitly selects a value on question screens.
  const continueDisabled =
    (step === 'lastPeriod' && draft.lastPeriodStart == null) ||
    (step === 'cycle' && draft.cycleLength == null) ||
    (step === 'length' && draft.periodLength == null);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Same 402-wide column as display setup */}
      <View style={styles.frame}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Top bar: round back button + step label/title (question screens only), as in display setup */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={handleBack}
              disabled={saving}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Back"
              accessibilityState={{ disabled: saving }}
              style={({ pressed }) => [
                styles.backButton,
                { backgroundColor: colors.backgroundElement, borderColor: colors.backgroundSelected },
                { opacity: saving ? 0.45 : pressed ? 0.7 : 1 },
              ]}
            >
              <SymbolView
                name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
                size={24}
                weight="semibold"
                tintColor={colors.text}
              />
            </Pressable>
            {info && (
              <View style={styles.stepLabel}>
                <Text style={{ color: colors.text, fontFamily: regular, fontSize: 16 * fontScale, lineHeight: 20 * fontScale, textAlign: 'center' }}>
                  Step {info.number}
                </Text>
                <Text
                  accessibilityRole="header"
                  style={{ color: colors.text, fontFamily: bold, fontWeight: '700', fontSize: 23 * fontScale, lineHeight: 27 * fontScale, textAlign: 'center' }}
                >
                  {info.title}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Step content (intro is centred vertically, like the display intro) */}
        <View style={[styles.content, step === 'intro' && styles.introCenter, saving && styles.disabled]}>
          {/* Intro */}
          {step === 'intro' && (
            <View style={styles.introContent}>
              <Image
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                source={periodDrop}
                contentFit="contain"
                style={styles.introIllustration}
              />
              <Text
                accessibilityRole="header"
                style={[styles.introTitle, { color: colors.text, fontFamily: bold, fontSize: 33 * fontScale, lineHeight: 38 * fontScale }]}
              >
                Let’s start tracking your period!
              </Text>
              <Text
                style={[styles.introText, { color: colors.text, fontFamily: regular, fontSize: 16 * fontScale, lineHeight: 20 * fontScale }]}
              >
                This records your last period to improve cycle predictions.
              </Text>
            </View>
          )}

          {/* Step 1: last period date — calendar picker, today or earlier */}
          {step === 'lastPeriod' && (
            <DatePickerContent
              value={draft.lastPeriodStart}
              today={today}
              onChange={(d) => setDraft({ ...draft, lastPeriodStart: d })}
              colors={colors}
              fontScale={fontScale}
              titleFont={bold}
            />
          )}

          {/* Step 2: cycle length — vertical wheel picker, 21–45 days */}
          {step === 'cycle' && (
            <WheelPickerContent
              title="What is your typical cycle length?"
              subtitle={'This is the number of days from the first day of full-flow menstrual bleeding to the day before the next period.'}
              range={CYCLE_RANGE}
              unit="Days"
              defaultValue={28}
              value={draft.cycleLength}
              onChange={(n) => setDraft({ ...draft, cycleLength: n })}
              colors={colors}
              fontScale={fontScale}
              titleFont={bold}
            />
          )}

          {/* Step 3: period length — vertical wheel picker, 1–12 days */}
          {step === 'length' && (
            <WheelPickerContent
              title="What is your typical period length?"
              subtitle="This is the period of menstrual bleeding."
              range={PERIOD_RANGE}
              unit="Days"
              defaultValue={5}
              value={draft.periodLength}
              onChange={(n) => setDraft({ ...draft, periodLength: n })}
              colors={colors}
              fontScale={fontScale}
              titleFont={bold}
            />
          )}
        </View>

        {/* Progress dots for question screens (3 steps) */}
        {questionIndex >= 0 && (
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 1, max: 3, now: questionIndex + 1 }}
            accessibilityLabel={`Step ${questionIndex + 1} of 3`}
            style={styles.dots}
          >
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  {
                    width: i === questionIndex ? 16 : 8,
                    backgroundColor: i === questionIndex ? OnboardingColors.brand : OnboardingColors.progressInactive,
                  },
                ]}
              />
            ))}
          </View>
        )}

        {/* Error with retry — shown after a failed save */}
        {error && (
          <Text style={[styles.error, { fontSize: 14 * fontScale }]}>{error}</Text>
        )}

        {/* Action buttons: Continue/Finish and Skip/"I'm not sure" */}
        <View style={styles.actions}>
          <Pressable
            onPress={handleContinue}
            disabled={saving || continueDisabled}
            accessibilityRole="button"
            accessibilityLabel={saving ? 'Saving' : isLast ? 'Finish' : 'Continue'}
            style={({ pressed }) => [
              styles.primaryButton,
              { opacity: (saving || continueDisabled) ? 0.45 : pressed ? 0.82 : 1 },
            ]}
          >
            <Text style={[styles.primaryButtonText, { fontFamily: bold, fontSize: 16 * fontScale, lineHeight: 24 * fontScale }]}>
              {saving ? 'Saving...' : isLast ? 'Finish' : 'Continue'}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleSkip}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel={step === 'intro' ? 'Skip for now' : "I'm not sure"}
            style={({ pressed }) => [styles.textButton, { opacity: saving ? 0.45 : pressed ? 0.65 : 1 }]}
          >
            <Text style={[styles.textButtonLabel, { fontFamily: bold, fontSize: 16 * fontScale, lineHeight: 20 * fontScale }]}>
              {step === 'intro' ? 'Skip for now' : "I'm not sure"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
      </View>
    </View>
  );
}

type Colors = Appearance['colors'];

/** Calendar month grid for picking the last period start date. No future dates allowed. */
function DatePickerContent({ value, today, onChange, colors, fontScale, titleFont }: {
  value: string | null; today: string; onChange: (d: string) => void;
  colors: Colors; fontScale: number; titleFont?: string;
}) {
  const todayParts = parseDate(today)!;
  const todayMonth: YearMonth = { year: todayParts.year, month: todayParts.month };
  // Start on the month of the existing value, or today's month.
  const [month, setMonth] = useState<YearMonth>(
    value ? parseMonth(value.slice(0, 7)) ?? todayMonth : todayMonth,
  );
  const grid = buildMonthGrid(month);
  const isCurrentMonth = month.year === todayMonth.year && month.month === todayMonth.month;

  return (
    <>
      <Text style={[styles.questionTitle, { color: colors.text, fontFamily: titleFont, fontSize: 22 * fontScale }]}>
        When was the start of your last period?
      </Text>
      <Text style={{ color: colors.text, fontSize: 14 * fontScale, lineHeight: 20 * fontScale }}>
        Tap on a date below to choose the start of your last period.
      </Text>

      {/* Month nav: title with chevron on left, arrows on right */}
      <View style={styles.monthNav}>
        <View style={styles.monthTitle}>
          <Text style={{ color: colors.text, fontFamily: titleFont, fontSize: 16 * fontScale, fontWeight: '700' }}>
            {monthTitle(month)}
          </Text>
          <SymbolView
            name={{ ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }}
            size={18}
            tintColor={colors.text}
          />
        </View>
        <View style={styles.monthArrows}>
          <Pressable
            onPress={() => setMonth(addMonths(month, -1))}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            hitSlop={12}
          >
            <SymbolView
              name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
              size={20}
              tintColor={colors.text}
            />
          </Pressable>
          {/* Disabled when already on today's month — no future months */}
          <Pressable
            onPress={() => {
              const next = addMonths(month, 1);
              if (next.year < todayMonth.year ||
                (next.year === todayMonth.year && next.month <= todayMonth.month)) {
                setMonth(next);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            disabled={isCurrentMonth}
            hitSlop={12}
            style={{ opacity: isCurrentMonth ? 0.3 : 1 }}
          >
            <SymbolView
              name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
              size={20}
              tintColor={colors.text}
            />
          </Pressable>
        </View>
      </View>

      {/* Full weekday headers (SUN–SAT) */}
      <View style={[styles.weekRow, styles.weekBand, { backgroundColor: colors.backgroundElement }]}>
        {WEEKDAY_NAMES.map((name, i) => (
          <Text key={i} style={[styles.weekCell, { color: colors.text, fontSize: 11 * fontScale }]}>
            {name}
          </Text>
        ))}
      </View>

      {/* Day grid, as in Figma: chosen date = pink drop with red number, today = filled red circle, future = dimmed */}
      {grid.map((week, wi) => (
        <View key={wi} style={styles.weekRow}>
          {week.map((dateStr, di) => {
            if (!dateStr) return <View key={di} style={styles.dayCell} />;
            const isFuture = dateStr > today;
            const isSelected = dateStr === value;
            const isToday = dateStr === today;
            return (
              <Pressable
                key={di}
                onPress={() => { if (!isFuture) onChange(dateStr); }}
                disabled={isFuture}
                accessibilityRole="button"
                accessibilityLabel={`${dateStr}${isSelected ? ', selected' : ''}${isToday ? ', today' : ''}${isFuture ? ', future date' : ''}`}
                style={[styles.dayCell, isFuture && { opacity: 0.45 }]}
              >
                <View style={styles.dayMark}>
                  {isSelected && <View style={styles.dayDrop} />}
                  {isToday && !isSelected && <View style={styles.dayToday} />}
                  <Text style={{
                    color: isSelected ? OnboardingColors.brand : isToday ? OnboardingColors.white : colors.text,
                    fontWeight: isSelected || isToday ? '700' : '400',
                    fontSize: 14 * fontScale,
                    textAlign: 'center',
                  }}>
                    {parseDate(dateStr)!.day}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </>
  );
}

/**
 * Vertical wheel picker for numeric values (cycle length, period length).
 * Snaps to items on scroll; center item is visually prominent.
 */
function WheelPickerContent({ title, subtitle, range, unit, defaultValue, value, onChange, colors, fontScale, titleFont }: {
  title: string; subtitle: string; range: number[]; unit: string; defaultValue: number;
  value: number | null; onChange: (n: number) => void;
  colors: Colors; fontScale: number; titleFont?: string;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const defaultIndex = range.indexOf(defaultValue);
  // Track which index is visually centered for styling.
  const [centerIndex, setCenterIndex] = useState(
    value != null ? range.indexOf(value) : defaultIndex,
  );

  // contentOffset is ignored on web, so scroll to the starting item once on open.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: centerIndex * ITEM_HEIGHT, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Called when scroll settles — update selection to whichever item is centered.
  function handleScrollEnd(y: number) {
    const idx = Math.max(0, Math.min(range.length - 1, Math.round(y / ITEM_HEIGHT)));
    setCenterIndex(idx);
    onChange(range[idx]);
  }

  return (
    <>
      <Text style={[styles.questionTitle, { color: colors.text, fontFamily: titleFont, fontSize: 22 * fontScale }]}>
        {title}
      </Text>
      <Text style={{ color: colors.text, fontSize: 14 * fontScale, lineHeight: 20 * fontScale }}>
        {subtitle}
      </Text>

      <View style={[styles.wheelContainer, { height: PICKER_HEIGHT }]}>
        {/* Center highlight bar, drawn first so it sits behind the numbers */}
        <View pointerEvents="none" style={[styles.wheelHighlight, {
          top: Math.floor(VISIBLE_COUNT / 2) * ITEM_HEIGHT,
          backgroundColor: colors.backgroundElement,
        }]} />
        <ScrollView
          ref={scrollRef}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          contentOffset={{ x: 0, y: centerIndex * ITEM_HEIGHT }}
          onMomentumScrollEnd={(e) => handleScrollEnd(e.nativeEvent.contentOffset.y)}
        >
          {/* Top/bottom padding so first/last items can reach the center */}
          <View style={{ paddingVertical: PICKER_PAD }}>
            {range.map((n, i) => {
              const dist = Math.abs(i - centerIndex);
              return (
                <Pressable
                  key={n}
                  onPress={() => {
                    setCenterIndex(i);
                    onChange(n);
                    scrollRef.current?.scrollTo({ y: i * ITEM_HEIGHT, animated: true });
                  }}
                  accessibilityRole="radio"
                  accessibilityLabel={`${n} ${unit}`}
                  accessibilityState={{ checked: n === value }}
                  style={styles.wheelItem}
                >
                  <Text style={{
                    color: colors.text,
                    // Figma: selected row is regular weight; rows shrink and fade with distance.
                    fontSize: [20, 15, 12, 10][Math.min(dist, 3)] * fontScale,
                    opacity: [1, 0.55, 0.45, 0.35][Math.min(dist, 3)],
                  }}>
                    {n} {unit}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // Layout values below are copied from display-setup.tsx so both flows match.
  frame: { flex: 1, width: '100%', maxWidth: 402, alignSelf: 'center' },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.four, paddingBottom: 40 },
  header: { minHeight: 98, paddingTop: Spacing.five, paddingBottom: Spacing.three },
  headerRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  backButton: {
    flexShrink: 0,
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
    // Right margin = back button (50) + gap, so the title is centred on the screen.
  stepLabel: { flex: 1, alignItems: 'center', justifyContent: 'center', marginRight: 50 + Spacing.three },
  content: { flexGrow: 1, gap: Spacing.three },
  introCenter: { justifyContent: 'center' },
  disabled: { opacity: 0.5 },
  introContent: { alignItems: 'center', gap: Spacing.three },
  introIllustration: { width: 160, height: 160 },
  introTitle: { fontWeight: '700', textAlign: 'center' },
  introText: { textAlign: 'center' },
  questionTitle: { fontWeight: '700' },
  error: { color: OnboardingColors.brand, marginTop: Spacing.two, textAlign: 'center' },
  actions: { width: '100%', alignItems: 'center', gap: Spacing.three, marginTop: Spacing.three },
  primaryButton: {
    width: '100%',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
    borderRadius: 100,
    backgroundColor: OnboardingColors.brand,
    shadowColor: OnboardingColors.brandPressed,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  primaryButtonText: { color: OnboardingColors.white, fontWeight: '700', textAlign: 'center' },
  textButton: {
    minHeight: 51,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
  },
  textButtonLabel: {
    color: OnboardingColors.brand,
    fontWeight: '700',
    textAlign: 'center',
    textDecorationLine: 'underline',
    textDecorationColor: OnboardingColors.brand,
  },
  dots: {
    height: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  dot: { height: 8, borderRadius: 4 },
  // Calendar styles
  monthNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  monthTitle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  monthArrows: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  weekRow: { flexDirection: 'row' },
  weekBand: { borderRadius: 4 },
  weekCell: { flex: 1, textAlign: 'center', paddingVertical: Spacing.one },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.one,
  },
  // 32x32 box; the drop or circle is drawn behind the number.
  dayMark: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  // Drop: a rounded square turned 45°, with the top corner left sharp.
  dayDrop: {
    position: 'absolute',
    width: 28,
    height: 28,
    backgroundColor: CHOSEN_DATE_PINK,
    borderRadius: 14,
    borderTopLeftRadius: 0,
    transform: [{ rotate: '45deg' }],
  },
  dayToday: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: OnboardingColors.brand,
  },
  // Wheel picker styles
  wheelContainer: { overflow: 'hidden', marginTop: Spacing.two },
  wheelItem: { height: ITEM_HEIGHT, justifyContent: 'center', alignItems: 'center' },
  wheelHighlight: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    borderRadius: 4,
  },
});

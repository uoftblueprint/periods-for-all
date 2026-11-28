import { Image, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { OnboardingFonts } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import type { SpoonPriority, SpoonTaskKind } from '@/features/spoons/contracts';
import { getTaskUIColors } from '@/features/spoons/task-ui-colors';
import { SpoonArtwork } from '@/features/spoons/spoon-artwork';

const calendarIcon = require('@/assets/images/task-icons/calendar.png');
const timeIcon = require('@/assets/images/task-icons/time.png');
const priorityIcons = {
  low: require('@/assets/images/task-icons/low.png'),
  medium: require('@/assets/images/task-icons/medium.png'),
  high: require('@/assets/images/task-icons/high.png'),
};

type SharedProps = { appearance: Appearance; disabled?: boolean; error?: string };

type SpoonAmountSelectorProps = SharedProps & {
  kind: SpoonTaskKind;
  value: number;
  onChange: (amount: number) => void;
};

function ErrorMessage({ error, appearance }: Pick<SharedProps, 'error' | 'appearance'>) {
  if (!error) return null;
  return (
    <Text accessibilityRole="alert" style={{ color: getTaskUIColors(appearance).error }}>
      {error}
    </Text>
  );
}

export function SpoonAmountSelector({
  kind, value, onChange, appearance, disabled = false, error,
}: SpoonAmountSelectorProps) {
  const colors = getTaskUIColors(appearance);
  const action = kind === 'spend' ? 'energy spent' : 'energy restored';
  return (
    <View accessibilityRole="radiogroup" style={styles.section}>
      <View style={styles.spoonHeadingRow}>
        <Text style={[styles.heading, { color: colors.secondaryText, fontSize: 19 * appearance.fontScale }]}>
          {kind === 'spend' ? 'Spoon Cost' : 'Spoon Worth'}
        </Text>
        <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>ⓘ{value > 0 ? ` ${value} ${value === 1 ? 'Spoon' : 'Spoons'}` : ''}</Text>
        <Pressable accessibilityRole="radio" accessibilityLabel={`0 spoons, ${action}`} accessibilityState={{ checked: value === 0, disabled }} disabled={disabled} onPress={() => onChange(0)} style={styles.zeroChoice}>
          <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>None (0)</Text>
        </Pressable>
      </View>
      <View style={styles.spoonRow}>
        {Array.from({ length: 5 }, (_, index) => {
          const amount = index + 1;
          return (
            <Pressable
              key={amount}
              accessibilityRole="radio"
              accessibilityLabel={`${amount} spoons, ${action}`}
              accessibilityState={{ checked: value === amount, disabled }}
              disabled={disabled}
              onPress={() => onChange(amount)}
              style={styles.spoonOption}
            >
              <SpoonArtwork state={amount <= value ? kind : 'empty'} />
            </Pressable>
          );
        })}
      </View>
      <ErrorMessage error={error} appearance={appearance} />
    </View>
  );
}

type PrioritySelectorProps = SharedProps & {
  value?: SpoonPriority;
  onChange: (priority: SpoonPriority) => void;
};

const priorities: readonly { value: SpoonPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function PrioritySelector({
  value, onChange, appearance, disabled = false, error,
}: PrioritySelectorProps) {
  const colors = getTaskUIColors(appearance);
  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: colors.text, fontSize: 19 * appearance.fontScale }]}>Priority</Text>
      <View accessibilityRole="radiogroup" style={styles.optionRow}>
        {priorities.map((priority) => {
          const selected = value === priority.value;
          return (
            <Pressable
              key={priority.value}
              accessibilityRole="radio"
              accessibilityLabel={`${priority.label} priority`}
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(priority.value)}
              style={[styles.priorityOption, { borderColor: highContrastBorder(appearance, priority.value), backgroundColor: highContrastFill(appearance, priority.value), borderBottomWidth: selected ? 3 : 1 }]}
            >
              <Image source={priorityIcons[priority.value]} style={styles.priorityIcon} />
              <Text style={{ color: disabled ? colors.disabled : colors.text, fontSize: 16 * appearance.fontScale }}>{priority.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <ErrorMessage error={error} appearance={appearance} />
    </View>
  );
}

function highContrastBorder(appearance: Appearance, priority: SpoonPriority) {
  if (appearance.colors.background === '#FFFFFF' || appearance.colors.background === '#000000') return getTaskUIColors(appearance).border;
  return { low: '#B5A8FF', medium: '#FFB49D', high: '#FF9995' }[priority];
}

function highContrastFill(appearance: Appearance, priority: SpoonPriority) {
  if (appearance.colors.background === '#FFFFFF' || appearance.colors.background === '#000000') return getTaskUIColors(appearance).field;
  return { low: '#ECE8FF', medium: '#FFF0E8', high: '#FFE1DF' }[priority];
}

type OptionalScheduleFieldsProps = {
  appearance: Appearance;
  disabled?: boolean;
  dateEnabled: boolean;
  date: string;
  timeEnabled: boolean;
  time: string;
  errors?: { date?: string; time?: string };
  onDateEnabledChange: (enabled: boolean) => void;
  onDateChange: (date: string) => void;
  onTimeEnabledChange: (enabled: boolean) => void;
  onTimeChange: (time: string) => void;
};

export function OptionalScheduleFields(props: OptionalScheduleFieldsProps) {
  const { appearance, disabled = false } = props;
  const colors = getTaskUIColors(appearance);
  const rows = [
    {
      label: 'Date', enabled: props.dateEnabled, value: props.date,
      placeholder: 'YYYY-MM-DD', inputLabel: 'Task date', error: props.errors?.date,
      onToggle: props.onDateEnabledChange, onChange: props.onDateChange,
    },
    {
      label: 'Time', enabled: props.timeEnabled, value: props.time,
      placeholder: 'HH:mm', inputLabel: 'Task time', error: props.errors?.time,
      onToggle: props.onTimeEnabledChange, onChange: props.onTimeChange,
    },
  ];
  return (
    <View style={styles.scheduleSection}>
      {rows.map((row) => (
        <View key={row.label} style={[styles.scheduleRow, { borderColor: colors.border }]}>
          <View style={styles.toggleRow}>
            <View style={styles.scheduleLabel}>
              <Image source={row.label === 'Date' ? calendarIcon : timeIcon} style={styles.scheduleIcon} />
              <Text style={[styles.heading, { color: colors.text, fontSize: 19 * appearance.fontScale }]}>{row.label}</Text>
            </View>
            <Switch
              accessibilityLabel={`Include ${row.label.toLowerCase()}`}
              accessibilityState={{ checked: row.enabled, disabled }}
              disabled={disabled}
              value={row.enabled}
              onValueChange={row.onToggle}
            />
          </View>
          {row.enabled && (
            <>
              <TextInput
                accessibilityLabel={row.inputLabel}
                value={row.value}
                onChangeText={row.onChange}
                editable={!disabled}
                placeholder={row.placeholder}
                placeholderTextColor={colors.secondaryText}
                inputMode="numeric"
                style={[
                  styles.input,
                  { color: colors.text, backgroundColor: colors.field, borderColor: row.error ? colors.error : colors.border, fontSize: 16 * appearance.fontScale },
                ]}
              />
              <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>No reminder will be sent.</Text>
              <ErrorMessage error={row.error} appearance={appearance} />
            </>
          )}
        </View>
      ))}
    </View>
  );
}

type TaskNotesFieldProps = SharedProps & { value: string; onChangeText: (notes: string) => void };

export function TaskNotesField({
  value, onChangeText, appearance, disabled = false, error,
}: TaskNotesFieldProps) {
  const colors = getTaskUIColors(appearance);
  return (
    <View style={styles.section}>
      <TextInput
        accessibilityLabel="Task notes"
        value={value}
        onChangeText={onChangeText}
        editable={!disabled}
        multiline
        placeholder="Write down your notes here..."
        placeholderTextColor={colors.secondaryText}
        style={[styles.input, styles.notes, { color: colors.text, backgroundColor: colors.field, borderColor: colors.border, fontSize: 16 * appearance.fontScale }]}
      />
      <ErrorMessage error={error} appearance={appearance} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  heading: { fontFamily: OnboardingFonts.bold },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  spoonHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  zeroChoice: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 4 },
  spoonRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 2, maxWidth: 360 },
  spoonOption: {
    flex: 1, minWidth: 0, minHeight: 64, alignItems: 'center', justifyContent: 'center',
  },
  priorityOption: {
    minHeight: 44, minWidth: 72, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderRadius: 22, paddingHorizontal: 12,
  },
  priorityIcon: { width: 16, height: 16 },
  scheduleSection: { gap: 8 },
  scheduleRow: { borderTopWidth: 1, borderBottomWidth: 1, gap: 8, paddingHorizontal: 24, paddingVertical: 12 },
  toggleRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  scheduleLabel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  scheduleIcon: { width: 24, height: 24 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 },
  notes: { minHeight: 80, textAlignVertical: 'top' },
});

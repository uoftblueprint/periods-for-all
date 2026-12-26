import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { OnboardingFonts } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import type { SpoonDay } from './contracts';
import { MAX_SPOONS } from './balance';
import { SetupProgress, SpoonButton, SpoonDialog, useSpoonLayout } from './spoon-controls';
import { spoonCount } from './spend-task-actions';
import { getTaskUIColors } from './task-ui-colors';

type SpoonOverviewProps = {
  day: SpoonDay | null;
  appearance: Appearance;
  onSaveStartingEnergy: (amount: number) => Promise<void>;
  loadError?: boolean;
  onRetryLoad?: () => void;
  hasPrevious?: boolean;
  disabled?: boolean;
};

const full = require('@/assets/images/spoons/spoon-full.png');
const empty = require('@/assets/images/spoons/spoon-empty.png');
const choice = require('@/assets/images/spoons/empty-shape.png');
const positions = Array.from({ length: MAX_SPOONS }, (_, index) => index + 1);
const count = (n: number) => `${n} ${n === 1 ? 'Spoon' : 'Spoons'}`;

function SpoonScale({ value, appearance, onChange, disabled, setup }: {
  value: number | null; appearance: Appearance; onChange?: (value: number) => void;
  disabled?: boolean; setup?: boolean;
}) {
  const { tablet } = useSpoonLayout();
  const size = setup && tablet ? 144 : Math.min(120, 64 * appearance.fontScale);
  return (
    <View style={[styles.scale, { maxWidth: size * 5 + (tablet ? 96 : 34) }]}>
      {positions.map(n => {
        const filled = n <= (value ?? 0);
        const icon = <Image accessible={false} resizeMode="contain" source={filled ? full : onChange ? choice : empty}
          style={{ width: '100%', height: '100%', position: 'absolute', opacity: filled && onChange ? 0.8 : 1,
            transform: !filled && onChange ? [{ rotate: '-90deg' }] : undefined }} />;
        const frame = { width: size, flexShrink: 1, aspectRatio: 1, minHeight: 44, overflow: 'hidden' as const };
        return onChange ? (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={spoonCount(n)}
            accessibilityState={{ selected: value === n, disabled }} disabled={disabled}
            onPress={() => onChange(n)} style={frame}>{icon}</Pressable>
        ) : <View key={n} style={frame}>{icon}</View>;
      })}
    </View>
  );
}

function EnergyPicker({ appearance, day, onSaveStartingEnergy, onClose, hasPrevious }: SpoonOverviewProps & {
  day: SpoonDay; onClose: () => void;
}) {
  const [draft, setDraft] = useState(day.startingEnergy);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const colors = getTaskUIColors(appearance);
  const editing = day.startingEnergy !== null;
  const action = { flexGrow: 1, flexBasis: 132 * appearance.fontScale };

  async function save() {
    if (saving || draft === null) return;
    setSaving(true);
    setFailed(false);
    try {
      await onSaveStartingEnergy(draft);
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <SpoonDialog appearance={appearance} edit={editing} onClose={() => { if (editing && !saving) onClose(); }}
      title={editing ? `Edit Spoons · ${count(draft ?? 0)}` : 'How many energy spoons do you have today?'}>
      <SpoonScale value={draft} appearance={appearance} onChange={setDraft} disabled={saving} setup={!editing} />
      <View style={styles.options}>
        <Pressable accessibilityRole="button" accessibilityLabel="None" accessibilityState={{ selected: draft === 0, disabled: saving }}
          disabled={saving} onPress={() => setDraft(0)} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: colors.selectedBorder, fontSize: 16 * appearance.fontScale, textDecorationLine: 'underline' }}>None (0)</Text>
        </Pressable>
        {draft !== null && <Text accessibilityLiveRegion="polite" style={{ color: colors.secondaryText, fontSize: 16 * appearance.fontScale }}>
          {editing ? 'Starting energy · ' : ''}{spoonCount(draft)}
        </Text>}
      </View>
      {failed && <Text accessibilityRole="alert" style={{ color: colors.error, fontSize: 16 * appearance.fontScale }}>Couldn’t save your spoons. Try again.</Text>}
      {!editing && hasPrevious && <SetupProgress step={1} appearance={appearance} />}
      <View style={styles.options}>
        {editing && <View style={action}><SpoonButton appearance={appearance} label="Cancel" disabled={saving} onPress={onClose} /></View>}
        <View style={action}><SpoonButton appearance={appearance} primary disabled={draft === null || saving}
          label={saving ? 'Saving…' : failed ? 'Retry' : editing ? 'Save Changes' : 'Continue'} onPress={save} /></View>
      </View>
    </SpoonDialog>
  );
}

function DailyOverview(props: SpoonOverviewProps & { day: SpoonDay }) {
  const { day, appearance } = props;
  const [editing, setEditing] = useState(false);
  const colors = getTaskUIColors(appearance);
  const { inset, gap } = useSpoonLayout();
  return (
    <View style={{ backgroundColor: colors.surface, paddingHorizontal: inset, paddingVertical: gap, gap: 12,
      borderColor: colors.border, borderBottomWidth: 1 }}>
      <Text accessibilityLiveRegion="polite" style={{ color: colors.secondaryText, fontFamily: OnboardingFonts.regular, fontSize: 23 * appearance.fontScale }}>
        Today’s Spoons · <Text style={{ color: colors.text, fontFamily: OnboardingFonts.bold }}>{day.balance === null ? 'Not Recorded' : count(day.balance)}</Text>
      </Text>
      <SpoonScale value={day.balance} appearance={appearance} />
      {day.startingEnergy !== null && day.balance !== day.startingEnergy && (
        <Text style={{ color: colors.secondaryText, fontSize: 16 * appearance.fontScale }}>Started with {day.startingEnergy} · {day.balance} remaining</Text>
      )}
      <View style={{ marginTop: 12 }}>
        <SpoonButton appearance={appearance} label="Edit Spoons" disabled={props.disabled} onPress={() => setEditing(true)} />
      </View>
      {(day.startingEnergy === null || editing) && <EnergyPicker {...props} onClose={() => setEditing(false)} />}
    </View>
  );
}

export function SpoonOverview(props: SpoonOverviewProps) {
  const { appearance, day, loadError, onRetryLoad } = props;
  if (day) return <DailyOverview key={day.date} {...props} day={day} />;
  return (
    <View style={{ padding: 24, gap: 8 }}>
      <Text accessibilityRole={loadError ? 'alert' : undefined} accessibilityLiveRegion="polite"
        style={{ color: appearance.colors.text, fontSize: 16 * appearance.fontScale }}>
        {loadError ? "Couldn't load today's spoons." : "Loading today's spoons…"}
      </Text>
      {loadError && onRetryLoad && <SpoonButton appearance={appearance} label="Try again" onPress={onRetryLoad} />}
    </View>
  );
}

const styles = StyleSheet.create({
  scale: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', gap: 2 },
  options: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
});

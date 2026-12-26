import { StyleSheet, Switch, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';

export type MotionStepProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  appearance: Appearance;
  disabled?: boolean;
};

export function MotionStep({ value, onChange, appearance, disabled = false }: MotionStepProps) {
  const { colors, fontScale } = appearance;

  return (
    <View style={[styles.content, { backgroundColor: colors.background }]}>
      <Text style={{ color: colors.text, fontSize: 14 * fontScale, lineHeight: 20 * fontScale }}>
        This will change how much motion there is throughout the app.
      </Text>
      {/* Card: label + toggle only (Figma, Motion frame) */}
      <View
        style={[
          styles.row,
          { backgroundColor: colors.backgroundElement, borderColor: colors.backgroundSelected },
        ]}
      >
        <Text style={[styles.label, { color: colors.text, fontSize: 14 * fontScale }]}>
          Reduce Motion
        </Text>
        <Switch
          disabled={disabled}
          value={value}
          onValueChange={onChange}
          accessibilityLabel="Reduce Motion"
          accessibilityHint="Less animation throughout the app"
        />
      </View>
      <Text
        nativeID="reduce-motion-description"
        style={[
          styles.description,
          { color: colors.text, fontSize: 14 * fontScale, lineHeight: 20 * fontScale },
        ]}
      >
        Less animation throughout the app.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 12,
    borderWidth: 1,
  },
  label: { flex: 1, fontWeight: '700' },
  description: { paddingHorizontal: Spacing.three, marginTop: -Spacing.two },
});

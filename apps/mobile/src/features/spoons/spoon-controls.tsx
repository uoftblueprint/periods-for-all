import { Image } from 'expo-image';
import { useRef, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OnboardingColors, OnboardingFonts } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import { focusHeading } from '@/foundation/preview-screen';
import { getTaskUIColors } from './task-ui-colors';

export function useSpoonLayout() {
  const { width, height } = useWindowDimensions();
  const tablet = width >= 768;
  return { tablet, inset: tablet ? 40 : 24, gap: tablet && height > width ? 32 : 24, compact: height < 500 };
}

export function SpoonButton({ label, appearance, onPress, primary, disabled = false, add }: {
  label: string; appearance: Appearance; onPress: () => void;
  primary?: boolean; disabled?: boolean; add?: boolean;
}) {
  const colors = getTaskUIColors(appearance);
  const ink = primary ? colors.surface : colors.selectedBorder;
  const light = colors.selectedFill === OnboardingColors.brandSoft;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, {
        backgroundColor: primary ? colors.selectedBorder : colors.selectedFill,
        borderColor: primary || !light ? colors.selectedBorder : '#FFC9C5',
        borderBottomColor: primary || !light ? colors.selectedBorder : '#FF9690',
        opacity: disabled ? 0.55 : pressed ? 0.75 : 1,
      }]}>
      {add && <Image source={require('@/assets/images/spoons/plus.svg')} accessible={false}
        tintColor={light ? undefined : ink} style={{ width: 22 * appearance.fontScale, height: 22 * appearance.fontScale }} />}
      <Text style={{ color: ink, fontSize: 16 * appearance.fontScale, fontFamily: OnboardingFonts.bold, flexShrink: 1, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

export function SpoonDialog({ appearance, title, children, onClose, edit = false }: {
  appearance: Appearance; title: string; children: ReactNode; onClose: () => void; edit?: boolean;
}) {
  const colors = getTaskUIColors(appearance);
  const heading = useRef<Text>(null);
  const { inset, gap } = useSpoonLayout();
  const { width } = useWindowDimensions();
  const padding = width < 360 ? 16 : 24;
  return (
    <Modal transparent animationType={appearance.reduceMotion ? 'none' : 'fade'}
      onShow={() => focusHeading(heading.current)} onRequestClose={onClose}>
      <SafeAreaView style={[styles.overlay, { padding }, edit && { justifyContent: 'flex-start', padding: 0 }]}>
        <ScrollView accessibilityViewIsModal style={[styles.dialog, { backgroundColor: colors.surface },
          edit && { maxWidth: '100%', borderRadius: 0 }]}
          contentContainerStyle={{ gap: 12, paddingHorizontal: edit ? inset : padding, paddingVertical: edit ? gap : 24 }}>
          <Text ref={heading} tabIndex={-1} accessibilityRole="header"
            style={{ color: colors.text, fontFamily: edit ? OnboardingFonts.regular : OnboardingFonts.bold, fontSize: 23 * appearance.fontScale }}>
            {title}
          </Text>
          {children}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

export function SetupProgress({ step, appearance }: { step: 1 | 2; appearance: Appearance }) {
  const colors = getTaskUIColors(appearance);
  return (
    <View accessible accessibilityLabel={`Step ${step} of 2`} style={{ flexDirection: 'row', gap: 8, alignSelf: 'center' }}>
      {[1, 2].map(n => <View key={n} style={{ width: step === n ? 16 : 8, height: 8, borderRadius: 4,
        backgroundColor: step === n ? colors.selectedBorder : OnboardingColors.progressInactive }} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 46, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', gap: 8,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderBottomWidth: 2, borderRadius: 40 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#31281B80' },
  dialog: { flexGrow: 0, width: '100%', maxWidth: 786, maxHeight: '100%', borderRadius: 16 },
});

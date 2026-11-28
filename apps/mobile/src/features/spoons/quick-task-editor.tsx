import { useEffect, useReducer, useRef, useState } from 'react';
import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, useFonts } from '@expo-google-fonts/atkinson-hyperlegible';
import { Alert, Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ImageSourcePropType } from 'react-native';

import { OnboardingFonts } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import type { SpoonTaskDraft } from '@/features/spoons/contracts';
import {
  createTaskDraftState, reduceTaskDraft, validateTaskDraft,
  type TaskDraftErrors, type TaskDraftState,
} from '@/features/spoons/task-editor-state';
import { OptionalScheduleFields, SpoonAmountSelector } from '@/features/spoons/task-form-controls';
import type { TaskEditorMode } from '@/features/spoons/task-editor';
import { getTaskUIColors } from '@/features/spoons/task-ui-colors';

const listSpoon = require('@/assets/images/spoons/list-spoon.png');
const dateQuickIcon = require('@/assets/images/task-icons/date-quick.png');
const spoonQuickIcon = require('@/assets/images/task-icons/spoon-quick.png');
const moreQuickIcon = require('@/assets/images/task-icons/more-quick.png');
const deleteQuickIcon = require('@/assets/images/task-icons/delete-quick.png');

export type QuickTaskEditorProps = {
  mode: TaskEditorMode;
  appearance: Appearance;
  createSubtaskId: () => string;
  onSave: (draft: SpoonTaskDraft) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => Promise<void>;
  onOpenDetails: (state: TaskDraftState) => void;
};

export function QuickTaskEditor(props: QuickTaskEditorProps) {
  const source = props.mode.initialState ?? (props.mode.type === 'edit' ? props.mode.task : props.mode.kind);
  const identity = `${props.mode.type}:${props.mode.defaultDate}:${JSON.stringify(source)}`;
  return <QuickTaskEditorContent key={identity} {...props} />;
}

function QuickTaskEditorContent({ mode, appearance, onSave, onCancel, onDelete, onOpenDetails }: QuickTaskEditorProps) {
  useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [state, dispatch] = useReducer(
    reduceTaskDraft,
    mode,
    (source) => createTaskDraftState(source, source.initialState),
  );
  const [errors, setErrors] = useState<TaskDraftErrors>({});
  const [panel, setPanel] = useState<'spoons' | 'schedule' | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const mountedRef = useRef(true);
  const colors = getTaskUIColors(appearance);
  const completed = mode.type === 'edit' && mode.task.completion !== null;

  useEffect(() => () => { mountedRef.current = false; }, []);
  useEffect(() => {
    const shown = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (event) => setKeyboardHeight(event.endCoordinates.height));
    const hidden = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardHeight(0));
    return () => { shown.remove(); hidden.remove(); };
  }, []);

  const mutate = async (operation: () => Promise<void>, title: string) => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    try {
      await operation();
    } catch {
      Alert.alert(title, 'Your task is still here. Try again.');
    } finally {
      pendingRef.current = false;
      if (mountedRef.current) setPending(false);
    }
  };

  const save = () => {
    if (pendingRef.current) return;
    const result = validateTaskDraft(state);
    setErrors(result.errors);
    if (result.draft) void mutate(() => onSave(result.draft!), 'Could not save task');
  };

  const remove = () => {
    if (!onDelete || pendingRef.current) return;
    Alert.alert('Delete task?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (!mountedRef.current) return;
          void mutate(onDelete, 'Could not delete task');
        },
      },
    ]);
  };

  if (completed) {
    return (
      <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={{ color: colors.text }}>Undo completion before editing this task.</Text>
        <QuickAction label="Cancel editing" onPress={onCancel} appearance={appearance} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.editor, { backgroundColor: colors.surface, paddingBottom: keyboardHeight }]}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[styles.activeRow, { borderColor: errors.name ? colors.error : (appearance.colors.background === '#FFFFFF' ? colors.text : '#B9AB95') }]}>
          <View style={styles.checkboxTarget} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={[styles.checkbox, { borderColor: colors.secondaryText }]} />
          </View>
          <View style={styles.rowBody}>
            <TextInput
              accessibilityLabel="Task name"
              autoFocus
              placeholder="Task title"
              placeholderTextColor={colors.secondaryText}
              value={state.name}
              onChangeText={(name) => dispatch({ type: 'setName', name })}
              onSubmitEditing={save}
              editable={!pending}
              returnKeyType="done"
              style={[styles.name, { color: colors.text, fontSize: 16 * appearance.fontScale }]}
            />
            {mode.type === 'edit' && (
              <View style={styles.amountSummary}>
                {Array.from({ length: state.amount }, (_, index) => <Image key={index} source={listSpoon} style={styles.spoonIcon} />)}
                <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>{state.kind === 'spend' ? '-' : '+'}{state.amount} {state.amount === 1 ? 'spoon' : 'spoons'}</Text>
              </View>
            )}
          </View>
        </View>
        {errors.name && <Text accessibilityRole="alert" style={{ color: colors.error }}>{errors.name}</Text>}
        {panel === 'spoons' && (
          <SpoonAmountSelector
            kind={state.kind} value={state.amount} appearance={appearance} disabled={pending}
            error={errors.amount} onChange={(amount) => dispatch({ type: 'setAmount', amount })}
          />
        )}
        {panel === 'schedule' && (
          <OptionalScheduleFields
            appearance={appearance} disabled={pending}
            dateEnabled={state.dateEnabled} date={state.date}
            timeEnabled={state.timeEnabled} time={state.time}
            errors={{ date: errors.date, time: errors.time }}
            onDateEnabledChange={(enabled) => {
              dispatch({ type: 'setDateEnabled', enabled });
              if (enabled && !state.date) dispatch({ type: 'setDate', date: mode.defaultDate });
            }}
            onDateChange={(date) => dispatch({ type: 'setDate', date })}
            onTimeEnabledChange={(enabled) => dispatch({ type: 'setTimeEnabled', enabled })}
            onTimeChange={(time) => dispatch({ type: 'setTime', time })}
          />
        )}
      </ScrollView>
      <View style={[styles.footer, { backgroundColor: colors.surface }]}>
        <View style={styles.toolbar}>
          <QuickAction label="Date & Time" icon={dateQuickIcon} tone="brand" onPress={() => setPanel(panel === 'schedule' ? null : 'schedule')} appearance={appearance} disabled={pending} />
          <QuickAction label="Spoons" icon={spoonQuickIcon} tone="spoons" onPress={() => setPanel(panel === 'spoons' ? null : 'spoons')} appearance={appearance} disabled={pending} />
          <QuickAction label="More details" icon={moreQuickIcon} compact onPress={() => onOpenDetails(state)} appearance={appearance} disabled={pending} />
          {mode.type === 'create' ? (
            <QuickAction label="Discard new task" icon={deleteQuickIcon} compact onPress={onCancel} appearance={appearance} disabled={pending} destructive />
          ) : onDelete ? (
            <QuickAction label="Delete task" icon={deleteQuickIcon} compact onPress={remove} appearance={appearance} disabled={pending} destructive />
          ) : null}
        </View>
        <View style={styles.commitRow}>
          <QuickAction label="Cancel editing" text="Cancel" onPress={onCancel} appearance={appearance} disabled={pending} />
          <QuickAction label="Save task" text="Save task" tone="brand" onPress={save} appearance={appearance} disabled={pending} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function QuickAction({
  label, text, icon, tone = 'neutral', compact = false, onPress, appearance, disabled = false, destructive = false,
}: { label: string; text?: string; icon?: ImageSourcePropType; tone?: 'neutral' | 'brand' | 'spoons'; compact?: boolean; onPress: () => void; appearance: Appearance; disabled?: boolean; destructive?: boolean }) {
  const colors = getTaskUIColors(appearance);
  const highContrast = appearance.colors.background === '#FFFFFF';
  const dark = appearance.colors.background === '#000000';
  const fill = highContrast || dark ? colors.field : tone === 'spoons' ? '#E1F6FE' : tone === 'brand' || destructive ? '#FEE4E2' : colors.surface;
  const ink = disabled ? colors.disabled : highContrast || dark ? colors.text : tone === 'spoons' ? '#304E53' : tone === 'brand' || destructive ? '#A90D02' : colors.secondaryText;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress}
      style={[styles.action, compact && styles.compactAction, { backgroundColor: fill, borderColor: highContrast ? colors.text : dark ? colors.border : tone === 'neutral' ? colors.border : 'transparent' }]}
    >
      {icon && <Image source={icon} style={[styles.actionIcon, (highContrast || dark) && { tintColor: colors.text }]} />}
      {!compact && <Text style={{ color: ink, fontSize: 16 * appearance.fontScale, fontFamily: OnboardingFonts.regular }}>{text ?? label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 12, gap: 12, padding: 12 },
  editor: { width: '100%', flex: 1 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, gap: 12 },
  footer: { gap: 8, paddingVertical: 8 },
  activeRow: { minHeight: 44, borderWidth: 1, borderStyle: 'dashed', borderRadius: 4, flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  checkboxTarget: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  checkbox: { width: 18, height: 18, borderWidth: 2, borderRadius: 2 },
  rowBody: { flex: 1, minWidth: 0, paddingRight: 8, paddingTop: 4, paddingBottom: 6 },
  name: { minHeight: 28, padding: 0, fontFamily: OnboardingFonts.regular },
  amountSummary: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  spoonIcon: { width: 16, height: 16, marginRight: -4 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingHorizontal: 8 },
  commitRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 8 },
  action: {
    minHeight: 36, borderWidth: 1, borderRadius: 18, flexDirection: 'row', gap: 4,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 4,
  },
  compactAction: { minWidth: 36, paddingHorizontal: 8 },
  actionIcon: { width: 16, height: 16 },
});

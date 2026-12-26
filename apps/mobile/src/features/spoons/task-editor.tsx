import { useEffect, useReducer, useRef, useState } from 'react';
import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, useFonts } from '@expo-google-fonts/atkinson-hyperlegible';
import {
  Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';

import { OnboardingFonts } from '@/constants/theme';
import type { LocalDate } from '@/features/health/contracts';
import type { Appearance } from '@/features/settings/appearance';
import type { SpoonTaskDraft } from '@/features/spoons/contracts';
import {
  createTaskDraftState, reduceTaskDraft, validateTaskDraft,
  type TaskDraftErrors, type TaskDraftSource, type TaskDraftState,
} from '@/features/spoons/task-editor-state';
import {
  OptionalScheduleFields, PrioritySelector, SpoonAmountSelector, TaskNotesField,
} from '@/features/spoons/task-form-controls';
import { SubtaskEditor } from '@/features/spoons/subtask-editor';
import { getTaskUIColors } from '@/features/spoons/task-ui-colors';
import { SpoonArtwork } from '@/features/spoons/spoon-artwork';

const closeIcon = require('@/assets/images/task-icons/close.png');
const checkIcon = require('@/assets/images/task-icons/check.png');
const deleteIcon = require('@/assets/images/task-icons/delete-full.png');

export type TaskEditorMode = TaskDraftSource & {
  defaultDate: LocalDate;
  initialState?: TaskDraftState;
};

export type TaskEditorProps = {
  mode: TaskEditorMode;
  balance: number | null;
  budgetWarning?: string | null;
  appearance: Appearance;
  createSubtaskId: () => string;
  onSave: (draft: SpoonTaskDraft) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => Promise<void>;
  onRequestUndo?: () => void;
};

export function TaskEditor(props: TaskEditorProps) {
  const source = props.mode.initialState ?? (props.mode.type === 'edit' ? props.mode.task : props.mode.kind);
  const identity = `${props.mode.type}:${props.mode.defaultDate}:${JSON.stringify(source)}`;
  return <TaskEditorContent key={identity} {...props} />;
}

function TaskEditorContent({
  mode, balance, budgetWarning, appearance, createSubtaskId,
  onSave, onCancel, onDelete, onRequestUndo,
}: TaskEditorProps) {
  useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [state, dispatch] = useReducer(
    reduceTaskDraft,
    mode,
    (source) => createTaskDraftState(source, source.initialState),
  );
  const [errors, setErrors] = useState<TaskDraftErrors>({});
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const mountedRef = useRef(true);
  const colors = getTaskUIColors(appearance);
  const completed = mode.type === 'edit' && mode.task.completion !== null;

  useEffect(() => () => { mountedRef.current = false; }, []);

  const runMutation = async (operation: () => Promise<void>, failureTitle: string) => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    try {
      await operation();
    } catch {
      Alert.alert(failureTitle, 'Your task is still here. Try again.');
    } finally {
      pendingRef.current = false;
      if (mountedRef.current) setPending(false);
    }
  };

  const save = () => {
    if (completed || pendingRef.current) return;
    const result = validateTaskDraft(state);
    setErrors(result.errors);
    if (!result.draft) return;
    void runMutation(() => onSave(result.draft!), 'Could not save task');
  };

  const confirmDelete = () => {
    if (completed || pendingRef.current || !onDelete) return;
    Alert.alert('Delete task?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (!mountedRef.current) return;
          void runMutation(onDelete, 'Could not delete task');
        },
      },
    ]);
  };

  if (completed) {
    return (
      <View style={[styles.blocked, { backgroundColor: colors.surface }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Task Details</Text>
        <Text style={{ color: colors.text }}>Undo completion before editing or deleting this task.</Text>
        {onRequestUndo && (
          <ActionButton label="Undo completion" onPress={onRequestUndo} appearance={appearance} />
        )}
        <ActionButton label="Cancel editing" onPress={onCancel} appearance={appearance} secondary />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.field }]}
    >
      <View style={[styles.header, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <ActionButton label="Cancel editing" text="×" onPress={onCancel} appearance={appearance} secondary round disabled={pending} />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text, fontSize: 19 * appearance.fontScale }]}>Task Details</Text>
        <ActionButton label="Save task" text="✓" onPress={save} appearance={appearance} round disabled={pending} />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.secondaryText, fontSize: 23 * appearance.fontScale, fontFamily: OnboardingFonts.regular }}>
            Today’s Spoons · <Text style={{ color: colors.text, fontFamily: OnboardingFonts.bold }}>{balance === null ? 'Not set' : `${balance} Spoons`}</Text>
          </Text>
          <View style={styles.balanceRow}>
            {Array.from({ length: 5 }, (_, index) => <SpoonArtwork key={index} state={balance !== null && index < balance ? 'spend' : 'empty'} />)}
          </View>
        </View>
        {budgetWarning && (
          <Text accessibilityRole="alert" accessibilityLabel={budgetWarning} style={[styles.warning, { color: colors.error, backgroundColor: colors.surface }]}>
            {budgetWarning}
          </Text>
        )}
        <View style={[styles.taskSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TextInput
            accessibilityLabel="Task name"
            value={state.name}
            placeholder="New Task"
            placeholderTextColor={colors.secondaryText}
            onChangeText={(name) => dispatch({ type: 'setName', name })}
            editable={!pending}
            autoCapitalize="sentences"
            multiline
            style={[styles.nameInput, { color: colors.text, backgroundColor: colors.field, borderColor: errors.name ? colors.error : colors.border, fontSize: 19 * appearance.fontScale }]}
          />
          {errors.name && <Text accessibilityRole="alert" style={{ color: colors.error }}>{errors.name}</Text>}
          <SubtaskEditor
          subtasks={state.subtasks}
          appearance={appearance}
          createSubtaskId={createSubtaskId}
          disabled={pending}
          errors={errors.subtasks}
          onAdd={(id) => dispatch({ type: 'addSubtask', id })}
          onRename={(id, name) => dispatch({ type: 'renameSubtask', id, name })}
          onCheck={(id, done) => dispatch({ type: 'setSubtaskDone', id, done })}
          onRemove={(id) => dispatch({ type: 'removeSubtask', id })}
          />
        </View>
        <View style={[styles.formSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SpoonAmountSelector
            kind={state.kind} value={state.amount} appearance={appearance} disabled={pending}
            error={errors.amount} onChange={(amount) => dispatch({ type: 'setAmount', amount })}
          />
          <View style={styles.kindRow}>
            <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>Energy</Text>
            <Pressable accessibilityRole="radio" accessibilityLabel="Spend energy" accessibilityState={{ checked: state.kind === 'spend', disabled: pending }} disabled={pending} onPress={() => dispatch({ type: 'setKind', kind: 'spend' })} style={[styles.kindChip, { borderColor: colors.border, backgroundColor: state.kind === 'spend' ? colors.selectedFill : colors.surface }]}><Text style={{ color: colors.text }}>Spend</Text></Pressable>
            <Pressable accessibilityRole="radio" accessibilityLabel="Restore energy" accessibilityState={{ checked: state.kind === 'recharge', disabled: pending }} disabled={pending} onPress={() => dispatch({ type: 'setKind', kind: 'recharge' })} style={[styles.kindChip, { borderColor: colors.border, backgroundColor: state.kind === 'recharge' ? colors.selectedFill : colors.surface }]}><Text style={{ color: colors.text }}>Restore</Text></Pressable>
          </View>
        </View>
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
        <View style={[styles.formSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <PrioritySelector
            value={state.priority} appearance={appearance} disabled={pending}
            onChange={(priority) => dispatch({ type: 'setPriority', priority })}
          />
        </View>
        <View style={[styles.formSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TaskNotesField
            value={state.notes} appearance={appearance} disabled={pending}
            onChangeText={(notes) => dispatch({ type: 'setNotes', notes })}
          />
        </View>
        {mode.type === 'edit' && onDelete && (
          <ActionButton label="Delete task" text="Delete Task" onPress={confirmDelete} appearance={appearance} destructive disabled={pending} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ActionButton({
  label, text, onPress, appearance, disabled = false, secondary = false, destructive = false, round = false,
}: {
  label: string; onPress: () => void; appearance: Appearance;
  text?: string; disabled?: boolean; secondary?: boolean; destructive?: boolean; round?: boolean;
}) {
  const colors = getTaskUIColors(appearance);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.action,
        round && styles.roundAction,
        { borderColor: destructive ? '#FF9995' : secondary ? colors.border : colors.selectedBorder },
        !secondary && !destructive && { backgroundColor: colors.selectedBorder },
        destructive && { backgroundColor: '#FFE1DF' },
        secondary && { backgroundColor: colors.surface },
      ]}
    >
      {round ? <Image source={secondary ? closeIcon : checkIcon} style={[styles.roundIcon, { tintColor: secondary ? colors.text : colors.surface }]} /> : <>{destructive && <Image source={deleteIcon} style={styles.deleteIcon} />}<Text style={{ color: disabled ? colors.disabled : (destructive ? colors.error : secondary ? colors.text : colors.surface), fontSize: 16, fontFamily: OnboardingFonts.bold }}>{text ?? label}</Text></>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  blocked: { flex: 1, gap: 16, padding: 24 },
  header: {
    minHeight: 104, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 8, paddingHorizontal: 24, paddingVertical: 16,
  },
  title: { fontFamily: OnboardingFonts.bold, fontSize: 19 },
  content: { gap: 8, paddingBottom: 24 },
  summary: { padding: 24, gap: 12, borderBottomWidth: 1 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 2, maxWidth: 360 },
  warning: { paddingHorizontal: 24, paddingVertical: 8 },
  taskSection: { gap: 12, paddingHorizontal: 24, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1 },
  formSection: { paddingHorizontal: 24, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1 },
  nameInput: { minHeight: 56, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, fontFamily: OnboardingFonts.bold, textAlignVertical: 'top' },
  kindRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 },
  kindChip: { minHeight: 32, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, justifyContent: 'center' },
  action: {
    minHeight: 44, minWidth: 44, borderWidth: 1, borderRadius: 22, flexDirection: 'row', gap: 6,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8,
  },
  roundAction: { width: 50, height: 50, borderRadius: 25, paddingHorizontal: 0, paddingVertical: 0 },
  roundIcon: { width: 24, height: 24 },
  deleteIcon: { width: 20, height: 20 },
});

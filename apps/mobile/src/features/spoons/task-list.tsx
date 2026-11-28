import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, useFonts } from '@expo-google-fonts/atkinson-hyperlegible';

import { OnboardingFonts } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import type { SpoonTask } from '@/features/spoons/contracts';
import { getTaskUIColors } from '@/features/spoons/task-ui-colors';

const listSpoon = require('@/assets/images/spoons/list-spoon.png');

export type TaskListProps = {
  tasks: readonly SpoonTask[];
  appearance: Appearance;
  disabled?: boolean;
  onAddTask: () => void;
  onEditTask: (task: SpoonTask) => void;
  onToggleCompletion: (task: SpoonTask) => void;
};

export function TaskList({
  tasks, appearance, disabled = false, onAddTask, onEditTask, onToggleCompletion,
}: TaskListProps) {
  useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const colors = getTaskUIColors(appearance);
  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <View style={styles.headingRow}>
        <Text accessibilityRole="header" accessibilityLabel={`${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`} style={[styles.title, { color: colors.text, fontSize: 23 * appearance.fontScale }]}>Today’s Tasks</Text>
        <Text style={{ color: colors.secondaryText, fontSize: 19 * appearance.fontScale }}>{tasks.length}</Text>
      </View>
      <FlatList
        data={[...tasks]}
        keyExtractor={(task) => task.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={(
          <View style={styles.empty}>
            <Text style={{ color: colors.text, fontSize: 19 * appearance.fontScale }}>No tasks yet</Text>
            <Text style={{ color: colors.secondaryText }}>Plan something that spends or restores spoons.</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <TaskRow
            task={item} appearance={appearance} disabled={disabled}
            onEdit={() => onEditTask(item)} onToggle={() => onToggleCompletion(item)}
          />
        )}
      />
      <Pressable
        accessibilityRole="button" accessibilityLabel="Add a task" accessibilityState={{ disabled }}
        disabled={disabled} onPress={onAddTask}
        style={[styles.add, { borderColor: colors.selectedBorder, backgroundColor: colors.selectedFill }]}
      >
        <Text style={{ color: disabled ? colors.disabled : colors.selectedBorder, fontFamily: OnboardingFonts.bold, fontSize: 16 * appearance.fontScale }}>＋ Add a task</Text>
      </Pressable>
    </View>
  );
}

function TaskRow({
  task, appearance, disabled, onEdit, onToggle,
}: { task: SpoonTask; appearance: Appearance; disabled: boolean; onEdit: () => void; onToggle: () => void }) {
  const colors = getTaskUIColors(appearance);
  const completed = task.completion !== null;
  const amountLabel = `${task.kind === 'spend' ? '-' : '+'}${task.amount} ${task.amount === 1 ? 'spoon' : 'spoons'}`;
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`Mark ${task.name} ${completed ? 'incomplete' : 'complete'}`}
        accessibilityState={{ checked: completed, disabled }}
        disabled={disabled}
        onPress={onToggle}
        style={[styles.checkboxTarget]}
      >
        <View style={[styles.checkbox, { borderColor: colors.secondaryText }]}>
          {completed && <Text style={{ color: colors.text, fontSize: 15 }}>✓</Text>}
        </View>
      </Pressable>
      <Pressable accessibilityRole={completed ? undefined : 'button'} accessibilityLabel={completed ? undefined : `Edit ${task.name}`} accessibilityState={{ disabled }} disabled={disabled || completed} onPress={onEdit} style={styles.rowText}>
        <Text style={[styles.name, { color: colors.text, fontSize: 16 * appearance.fontScale }]}>{task.name}</Text>
        {task.time && <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>{task.time}</Text>}
        <View style={styles.amountRow}>
          <View style={styles.spoonIcons}>{Array.from({ length: task.amount }, (_, index) => <Image key={index} source={listSpoon} style={styles.spoonIcon} />)}</View>
          <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>{amountLabel}</Text>
        </View>
        {task.priority && <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>{task.priority[0].toUpperCase() + task.priority.slice(1)} priority</Text>}
        {task.subtasks?.length ? <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>{task.subtasks.filter((subtask) => subtask.done).length} of {task.subtasks.length} subtasks complete</Text> : null}
        {completed && <Text style={{ color: colors.secondaryText, fontSize: 14 * appearance.fontScale }}>Completed</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 16, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24 },
  headingRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  title: { fontFamily: OnboardingFonts.bold },
  list: { gap: 8, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 48 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  checkboxTarget: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  checkbox: { width: 18, height: 18, borderWidth: 2, borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, minHeight: 44, justifyContent: 'center', gap: 2, paddingTop: 4 },
  name: { flexShrink: 1 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  spoonIcons: { flexDirection: 'row' },
  spoonIcon: { width: 16, height: 16, marginRight: -4 },
  add: { minHeight: 48, borderWidth: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
});

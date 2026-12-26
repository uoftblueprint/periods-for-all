import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { OnboardingFonts } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import type { SpoonTask } from './contracts';
import { groupSpendTasks, spoonCount } from './spend-task-actions';
import { SpoonButton, useSpoonLayout } from './spoon-controls';
import { getTaskUIColors } from './task-ui-colors';

const priorityIcons = {
  low: require('@/assets/images/task-icons/low.png'),
  medium: require('@/assets/images/task-icons/medium.png'),
  high: require('@/assets/images/task-icons/high.png'),
};

export type TaskListProps = {
  tasks: readonly SpoonTask[];
  balance?: number | null;
  appearance: Appearance;
  disabled?: boolean;
  onAddTask: () => void;
  onEditTask: (task: SpoonTask) => void;
  onToggleCompletion: (task: SpoonTask) => void;
  onShowPrevious?: () => void;
};

export function TaskList({
  tasks, balance = null, appearance, disabled = false, onAddTask, onEditTask, onToggleCompletion, onShowPrevious,
}: TaskListProps) {
  const colors = getTaskUIColors(appearance);
  const { inset, gap } = useSpoonLayout();
  const { fontScale } = appearance;
  const { planned, completed, overBudget } = groupSpendTasks({ tasks, balance });
  const title = { color: colors.text, fontFamily: OnboardingFonts.bold, fontSize: 23 * fontScale, flexShrink: 1 };
  const row = (task: SpoonTask) => (
    <TaskRow key={task.id} task={task} appearance={appearance} disabled={disabled}
      onEdit={() => onEditTask(task)} onToggle={() => onToggleCompletion(task)} />
  );

  return (
    <View style={{ flexGrow: 1, paddingHorizontal: inset, paddingVertical: gap, backgroundColor: colors.surface,
      borderColor: colors.border, borderTopWidth: 1 }}>
      <View style={styles.heading}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text accessibilityRole="header" accessibilityLabel={`Today’s Tasks, ${tasks.length}`} style={title}>Today’s Tasks</Text>
          {tasks.length > 0 && <Text style={{ color: colors.secondaryText, fontSize: 19 * fontScale }}>{tasks.length}</Text>}
        </View>
        {onShowPrevious && <Pressable accessibilityRole="button" accessibilityLabel="Previous Tasks" disabled={disabled}
          onPress={onShowPrevious} style={[styles.listButton, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Image source={require('@/assets/images/spoons/list.svg')} accessible={false}
            tintColor={colors.text} style={{ width: 24 * fontScale, height: 24 * fontScale }} />
        </Pressable>}
      </View>
      {tasks.length === 0 && <Text style={{ color: colors.text, fontSize: 19 * fontScale }}>No tasks recorded.</Text>}
      {planned.map(row)}
      {completed.map(row)}
      {overBudget.length > 0 && (
        <View style={{ marginTop: 12, borderTopWidth: 1, borderColor: colors.border, paddingTop: 16 }}>
          <View style={styles.inline}>
            <Image source={require('@/assets/images/spoons/warning.svg')} accessible={false} style={{ width: 20 * fontScale, height: 20 * fontScale }} />
            <Text accessibilityRole="header" style={[title, { fontSize: 16 * fontScale }]}>Tasks Over Today’s Spoons</Text>
          </View>
          {overBudget.map(row)}
        </View>
      )}
      <View style={{ flexGrow: 1, justifyContent: 'flex-end', paddingTop: gap }}>
        <SpoonButton label="Add a task" add appearance={appearance} disabled={disabled} onPress={onAddTask} />
      </View>
    </View>
  );
}

export function TaskRow({ task, appearance, disabled, onEdit, onToggle, selected }: {
  task: SpoonTask; appearance: Appearance; disabled: boolean;
  onEdit?: () => void; onToggle: () => void; selected?: boolean;
}) {
  const colors = getTaskUIColors(appearance);
  const { fontScale } = appearance;
  const done = task.completion !== null;
  const checked = selected ?? done;
  const recharge = task.kind === 'recharge';
  const label = selected !== undefined ? `Move ${task.name} to today` : `Mark ${task.name} ${done ? 'incomplete' : 'complete'}`;
  const strike = done ? { textDecorationLine: 'line-through' as const } : undefined;
  const body = { fontFamily: OnboardingFonts.regular, color: colors.text, fontSize: 16 * fontScale };
  const detail = { ...body, color: colors.secondaryText, fontSize: 14 * fontScale };
  const [hour, minutes] = task.time?.split(':') ?? [];
  const time = hour ? `${Number(hour) % 12 || 12}:${minutes} ${Number(hour) >= 12 ? 'PM' : 'AM'}` : null;
  const amount = spoonCount(task.amount);
  const priority = task.priority && `${task.priority[0].toUpperCase() + task.priority.slice(1)} priority`;
  const progress = task.subtasks?.length ? `${task.subtasks.filter(sub => sub.done).length} of ${task.subtasks.length} subtasks complete` : null;
  const size = 18 * fontScale;
  const keyboard = Platform.OS === 'web' ? {
    onKeyDown: (event: Pick<KeyboardEvent, 'key' | 'repeat' | 'preventDefault'>) => {
      if (event.key !== ' ') return;
      event.preventDefault();
      if (!disabled && !event.repeat) onToggle();
    },
  } : {};
  const summary = [recharge ? `Restores ${amount}` : `Costs ${amount}`, time, priority, progress].filter(Boolean).join(', ');
  return (
    <View style={styles.row}>
      <Pressable {...keyboard} accessibilityRole="checkbox" accessibilityLabel={label} accessibilityHint={summary}
        accessibilityState={{ checked, disabled }} aria-checked={checked} disabled={disabled} onPress={onToggle}
        style={{ minHeight: 44, width: Math.max(44, size + 24), alignItems: 'center', paddingTop: 9 }}>
        <View style={{ width: size, height: size, borderWidth: 2, borderRadius: 2, alignItems: 'center', justifyContent: 'center',
          borderColor: checked ? colors.selectedBorder : colors.secondaryText, backgroundColor: checked ? colors.selectedBorder : 'transparent' }}>
          {checked && <Image source={require('@/assets/images/spoons/check.svg')} accessible={false} tintColor={colors.surface}
            style={{ width: size, height: size }} />}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={onEdit ? `${done ? 'View' : 'Edit'} ${task.name}` : `Select ${task.name}`}
        accessibilityHint={summary} accessibilityState={{ disabled }} disabled={disabled} onPress={onEdit ?? onToggle} style={styles.details}>
        <View style={styles.inline}>
          {task.priority && <Image accessible={false} source={priorityIcons[task.priority]} style={{ width: 14 * fontScale, height: 14 * fontScale }} />}
          <Text style={[body, strike, { flexShrink: 1 }]}>{task.name}</Text>
        </View>
        {time && <View style={styles.inline}>
          <Image accessible={false} source={require('@/assets/images/spoons/clock.svg')} tintColor={colors.secondaryText}
            style={{ width: 16 * fontScale, height: 16 * fontScale }} />
          <Text style={[detail, strike]}>{time}</Text>
        </View>}
        <View style={styles.inline}>
          {Array.from({ length: task.amount }, (_, i) => (
            <Image key={i} accessible={false} source={recharge ? require('@/assets/images/spoons/cost-spoon.svg') : require('@/assets/images/spoons/muted-cost.svg')}
              style={{ width: 12 * fontScale, height: 12 * fontScale }} />
          ))}
          <Text style={[detail, strike]}>{recharge ? '+' : '-'}{amount}</Text>
        </View>
        {progress && <Text style={detail}>{progress}</Text>}
        {done && <Text style={detail}>Completed</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, minHeight: 50 },
  listButton: { minWidth: 50, minHeight: 50, padding: 12, borderWidth: 1, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 56, marginLeft: -3 },
  details: { flex: 1, minHeight: 44, paddingVertical: 7, gap: 2 },
  inline: { flexDirection: 'row', gap: 3, alignItems: 'center', flexWrap: 'wrap' },
});

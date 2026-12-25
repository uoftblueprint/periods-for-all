// S4-09: the real Spoons route for the signed-in account.
// S4-03's overview and S4-04's task list and editors get data and callbacks from here;
// all saving goes through useSpoonDay, and leaving with an unsaved task asks first.
import { useEffect, useState } from 'react';
import { useNavigation } from 'expo-router';
import { usePreventRemove, type NavigationAction } from 'expo-router/react-navigation';
import { Alert, Text, View } from 'react-native';
import { getAppearance, type Appearance } from '@/features/settings/appearance';
import { useSettings } from '@/features/settings/settings-provider';
import { SpoonStoreError, type SpoonStore, type SpoonTask, type SpoonTaskDraft } from '@/features/spoons/contracts';
import { PreviousTasks } from '@/features/spoons/previous-tasks';
import { QuickTaskEditor } from '@/features/spoons/quick-task-editor';
import { getRechargeNotice } from '@/features/spoons/recharge-notice';
import { SpoonOverview } from '@/features/spoons/spoon-overview';
import { RequireSpoonStore } from '@/features/spoons/spoon-routes';
import { TaskEditor, type TaskEditorMode } from '@/features/spoons/task-editor';
import { TaskList } from '@/features/spoons/task-list';
import { newId, useSpoonDay } from '@/features/spoons/use-spoon-day';

export default function SpoonsRoute() {
  const appearance = getAppearance(useSettings().settings);
  return (
    <View style={{ flex: 1, backgroundColor: appearance.colors.background }}>
      <RequireSpoonStore appearance={appearance}>
        {/* key: a different account always gets a fresh screen, with nothing left from the last one */}
        {(store, userId) => <SpoonsContent key={userId} store={store} appearance={appearance} />}
      </RequireSpoonStore>
    </View>
  );
}

type OpenEditor = { view: 'quick' | 'details'; mode: TaskEditorMode };

function SpoonsContent({ store, appearance }: { store: SpoonStore; appearance: Appearance }) {
  const spoons = useSpoonDay(store);
  const [editor, setEditor] = useState<OpenEditor | null>(null);
  const [toggling, setToggling] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null); // S4-06: "Only 1 spoon was restored…"

  // ---- Leaving: an open editor holds an unsaved task, so ask instead of losing it silently ----
  const navigation = useNavigation();
  const [leaving, setLeaving] = useState<NavigationAction | null>(null);
  usePreventRemove(leaving === null && (editor !== null || toggling), ({ data }) => {
    if (toggling) {
      Alert.alert('Still saving', 'Wait a moment, then try again.');
      return;
    }
    Alert.alert('Discard this task?', 'Your changes haven’t been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => { setEditor(null); setLeaving(data.action); } },
    ]);
  });
  useEffect(() => {
    if (leaving) navigation.dispatch(leaving);
  }, [leaving, navigation]);

  // ---- Task actions. Editors keep the draft and show their own retry if these throw. ----
  async function saveDraft(draft: SpoonTaskDraft) {
    if (!editor) return;
    if (editor.mode.type === 'edit') await spoons.updateTask(editor.mode.task, draft);
    else await spoons.createTask(draft);
    setEditor(null);
  }
  async function deleteTask(task: SpoonTask) {
    await spoons.deleteTask(task);
    setEditor(null);
  }
  // S4-05's rule: completing a spend that costs more than what's left asks first.
  // Continue records it at 0 spoons; Cancel changes nothing.
  function toggle(task: SpoonTask) {
    const balance = spoons.day?.balance;
    if (!task.completion && task.kind === 'spend' && balance != null && task.amount > balance) {
      const count = (n: number) => `${n} ${n === 1 ? 'spoon' : 'spoons'}`;
      Alert.alert(
        'Not enough spoons',
        `${task.name} costs ${count(task.amount)}. You have ${count(balance)} left. If you continue, you’ll have 0 spoons left.`,
        [{ text: 'Cancel', style: 'cancel' }, { text: 'Continue', onPress: () => { void sendToggle(task); } }],
      );
      return;
    }
    void sendToggle(task);
  }
  async function sendToggle(task: SpoonTask) {
    setToggling(true);
    setTaskError(null);
    setNotice(null);
    try {
      const saved = await spoons.toggleCompletion(task);
      // A recharge that hit the 5-spoon maximum explains how much was actually restored.
      const updated = saved.flatMap((d) => d.tasks).find((item) => item.id === task.id);
      setNotice(updated ? getRechargeNotice(updated) : null);
    } catch (error) {
      setTaskError(error instanceof SpoonStoreError && error.code === 'unanswered-energy'
        ? 'Set today’s spoons before completing a task.'
        : 'Couldn’t update this task. Try again.');
    } finally {
      setToggling(false);
    }
  }

  if (editor) {
    const { mode } = editor;
    const editing = mode.type === 'edit' ? mode.task : null;
    const shared = {
      mode, appearance, createSubtaskId: newId,
      onSave: saveDraft,
      onCancel: () => setEditor(null),
      onDelete: editing ? () => deleteTask(editing) : undefined,
    };
    return editor.view === 'quick' ? (
      <QuickTaskEditor
        {...shared}
        onOpenDetails={(initialState) => setEditor({ view: 'details', mode: { ...mode, initialState } })}
      />
    ) : (
      <TaskEditor
        {...shared}
        balance={spoons.day?.balance ?? null}
        onRequestUndo={editing?.completion ? () => { void sendToggle(editing); setEditor(null); } : undefined}
      />
    );
  }

  const text = { color: appearance.colors.text, fontSize: 16 * appearance.fontScale, paddingHorizontal: 24 };
  return (
    <View style={{ flex: 1 }}>
      <SpoonOverview
        day={spoons.day}
        appearance={appearance}
        loadError={spoons.loadError}
        onRetryLoad={spoons.reload}
        onSaveStartingEnergy={spoons.setStartingEnergy}
      />
      {taskError && <Text accessibilityRole="alert" style={text}>{taskError}</Text>}
      {notice && <Text accessibilityLiveRegion="polite" style={text}>{notice}</Text>}
      {spoons.day && (
        <PreviousTasks
          tasks={spoons.previousTasks}
          todayDate={spoons.day.date}
          todayRevision={spoons.day.revision}
          appearance={appearance}
          // S4-07 builds the move request; revisions are re-read here so it always matches the store.
          onMove={(input) => {
            const task = spoons.previousTasks.find((item) => item.id === input.taskId);
            return task ? spoons.moveToToday(task) : Promise.resolve();
          }}
        />
      )}
      {spoons.day && (
        <TaskList
          tasks={spoons.day.tasks}
          appearance={appearance}
          disabled={toggling}
          onAddTask={() => setEditor({ view: 'quick', mode: { type: 'create', kind: 'spend', defaultDate: spoons.today } })}
          onEditTask={(task) => setEditor({ view: 'quick', mode: { type: 'edit', task, defaultDate: spoons.today } })}
          onToggleCompletion={toggle}
        />
      )}
    </View>
  );
}

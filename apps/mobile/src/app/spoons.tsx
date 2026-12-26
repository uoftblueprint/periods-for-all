// S4-09: the real Spoons route for the signed-in account.
// S4-03's overview and S4-04's task list and editors get data and callbacks from here;
// all saving goes through useSpoonDay, and leaving with an unsaved task asks first.
import { useEffect, useRef, useState } from 'react';
import { useNavigation } from 'expo-router';
import { usePreventRemove, type NavigationAction } from 'expo-router/react-navigation';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, useFonts } from '@expo-google-fonts/atkinson-hyperlegible';
import { OnboardingFonts } from '@/constants/theme';
import { SpoonButton, SpoonDialog, useSpoonLayout } from '@/features/spoons/spoon-controls';
import { SpoonNavigation } from '@/features/spoons/spoon-navigation';
import { spoonCount } from '@/features/spoons/spend-task-actions';
import { getTaskUIColors } from '@/features/spoons/task-ui-colors';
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
  useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const appearance = getAppearance(useSettings().settings);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: appearance.colors.background }}>
      <RequireSpoonStore appearance={appearance}>
        {/* key: a different account always gets a fresh screen, with nothing left from the last one */}
        {(store, userId) => <SpoonsContent key={userId} store={store} appearance={appearance} />}
      </RequireSpoonStore>
    </SafeAreaView>
  );
}

type OpenEditor = { view: 'quick' | 'details'; mode: TaskEditorMode };

function SpoonsContent({ store, appearance }: { store: SpoonStore; appearance: Appearance }) {
  const spoons = useSpoonDay(store);
  const scroll = useRef<ScrollView>(null);
  const { gap, inset, tablet, compact } = useSpoonLayout();
  const colors = getTaskUIColors(appearance);
  const [previous, setPrevious] = useState<'setup' | 'list' | null>(null);
  const [warning, setWarning] = useState<SpoonTask | null>(null);
  const [editor, setEditor] = useState<OpenEditor | null>(null);
  const [toggling, setToggling] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null); // S4-06: "Only 1 spoon was restored…"

  useEffect(() => {
    setWarning(null);
    setNotice(null);
    setTaskError(null);
    setPrevious(null);
  }, [spoons.today]);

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
      setWarning(task);
      return;
    }
    void sendToggle(task);
  }
  async function sendToggle(task: SpoonTask) {
    if (toggling) return;
    setWarning(null);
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
      scroll.current?.scrollTo({ y: 0, animated: false });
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

  const { day, previousStatus, previousTasks } = spoons;
  const text = { color: colors.text, fontSize: 16 * appearance.fontScale };
  const toTop = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const tabs = <SpoonNavigation appearance={appearance} disabled={toggling} onTop={toTop} />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.field }}>
      <ScrollView ref={scroll} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderBottomWidth: 1,
          paddingTop: compact ? 12 : tablet && appearance.fontScale > 1.5 ? 24 : 44, paddingBottom: 20, alignItems: 'center' }}>
          <Text accessibilityRole="header" style={{ color: colors.text, fontFamily: tablet ? OnboardingFonts.bold : OnboardingFonts.regular,
            fontSize: (tablet ? 23 : 19) * appearance.fontScale }}>Spoons</Text>
        </View>
        <SpoonOverview day={day} appearance={appearance} disabled={toggling} hasPrevious={previousTasks.length > 0}
          loadError={spoons.loadError} onRetryLoad={spoons.reload}
          onSaveStartingEnergy={async amount => {
            await spoons.setStartingEnergy(amount);
            setNotice(null);
            if (day?.startingEnergy === null) setPrevious('setup');
          }} />
        {day && <>
          <View style={{ height: tablet ? 16 : 8 }} />
          {(taskError || notice || previousStatus === 'error') && (
            <View style={{ gap: 8, paddingHorizontal: inset, paddingVertical: 12, backgroundColor: colors.surface }}>
              {taskError && <Text accessibilityRole="alert" style={[text, { color: colors.error }]}>{taskError}</Text>}
              {notice && <Text accessibilityLiveRegion="polite" style={text}>{notice}</Text>}
              {previousStatus === 'error' && <>
                <Text accessibilityRole="alert" style={text}>Couldn’t load previous tasks.</Text>
                <SpoonButton appearance={appearance} label="Retry previous tasks" disabled={toggling} onPress={spoons.reload} />
              </>}
            </View>
          )}
          {previous && previousStatus === 'ready' && (previous === 'list' || previousTasks.length > 0) && (
            <PreviousTasks key={day.date} appearance={appearance} tasks={previousTasks} setup={previous === 'setup'}
              onMove={spoons.moveToToday} onClose={() => setPrevious(null)} />
          )}
          <TaskList tasks={day.tasks} balance={day.balance} appearance={appearance} disabled={toggling}
            onShowPrevious={() => setPrevious('list')}
            onAddTask={() => setEditor({ view: 'quick', mode: { type: 'create', kind: 'spend', defaultDate: spoons.today } })}
            onEditTask={task => setEditor({ view: task.completion ? 'details' : 'quick', mode: { type: 'edit', task, defaultDate: spoons.today } })}
            onToggleCompletion={toggle} />
          {warning && day.balance !== null && (
            <SpoonDialog title="Not enough spoons" appearance={appearance} onClose={() => setWarning(null)}>
              <Text style={text}>{warning.name} costs {spoonCount(warning.amount)}. You have {spoonCount(day.balance)} left. If you continue, you’ll have 0 spoons left.</Text>
              <SpoonButton appearance={appearance} label="Cancel" onPress={() => setWarning(null)} />
              <SpoonButton appearance={appearance} primary label="Continue" onPress={() => sendToggle(warning)} />
            </SpoonDialog>
          )}
        </>}
        <View style={{ height: gap / 3 }} />
        {compact && tabs}
      </ScrollView>
      {!compact && tabs}
    </View>
  );
}

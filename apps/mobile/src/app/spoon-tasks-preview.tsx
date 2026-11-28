import { Stack } from 'expo-router';
import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold, useFonts } from '@expo-google-fonts/atkinson-hyperlegible';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getAppearance } from '@/features/settings/appearance';
import type { SpoonTask, SpoonTaskDraft } from '@/features/spoons/contracts';
import { QuickTaskEditor } from '@/features/spoons/quick-task-editor';
import { TaskEditor, type TaskEditorMode } from '@/features/spoons/task-editor';
import { TaskList } from '@/features/spoons/task-list';
import { getTaskUIColors } from '@/features/spoons/task-ui-colors';
import { defaultSettings, type Settings } from '@/foundation/contracts';

type Scenario = 'empty' | 'planned' | 'optionals' | 'completed' | 'spend' | 'recharge' | 'saving' | 'failure' | 'quick' | 'editing';
const TODAY = '2026-11-22';
const planned: SpoonTask = {
  id: 'planned', date: TODAY, name: 'Take a short walk', kind: 'spend', amount: 2, completion: null,
};
const optionals: SpoonTask = {
  ...planned, id: 'optionals', name: 'Prepare for a long accessible task example', amount: 3,
  time: '09:30', priority: 'high', notes: 'Bring water and take breaks.',
  subtasks: [{ id: 'water', name: 'Pack water', done: true }, { id: 'shoes', name: 'Wear shoes', done: false }],
};
const completed: SpoonTask = {
  ...planned,
  id: 'completed',
  completion: {
    taskId: 'completed', kind: 'complete', requestedAmount: 2, appliedChange: -2, at: '2026-11-22T10:00:00.000Z',
  },
};
const scenarios: readonly { id: Scenario; label: string }[] = [
  { id: 'empty', label: 'Empty' }, { id: 'planned', label: 'Planned' },
  { id: 'optionals', label: 'Filled optionals' }, { id: 'completed', label: 'Completed blocked' },
  { id: 'spend', label: 'Spend' }, { id: 'recharge', label: 'Recharge' },
  { id: 'saving', label: 'Saving' }, { id: 'failure', label: 'Injected failure' },
];

const wait = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

export default function SpoonTasksPreview() {
  useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
  const [scenario, setScenario] = useState<Scenario>('empty');
  const [tasks, setTasks] = useState<SpoonTask[]>([]);
  const [mode, setMode] = useState<TaskEditorMode>({ type: 'create', kind: 'spend', defaultDate: TODAY });
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [fontScaleOverride, setFontScaleOverride] = useState<number | null>(null);
  const [lastDraft, setLastDraft] = useState<SpoonTaskDraft | null>(null);
  const nextId = useRef(0);
  const appearance = { ...getAppearance(settings), ...(fontScaleOverride === null ? {} : { fontScale: fontScaleOverride }) };
  const colors = getTaskUIColors(appearance);
  const createSubtaskId = () => `preview-subtask-${++nextId.current}`;
  const chooseScenario = (id: Scenario) => {
    setScenario(id);
    setTasks(id === 'planned' ? [planned] : id === 'optionals' ? [optionals] : id === 'completed' ? [completed] : []);
    setMode({ type: 'create', kind: id === 'recharge' ? 'recharge' : 'spend', defaultDate: TODAY });
  };
  const save = async (draft: SpoonTaskDraft) => {
    if (scenario === 'saving') await wait(1500);
    if (scenario === 'failure') throw new Error('Injected preview failure');
    setTasks((current) => mode.type === 'edit'
      ? current.map((task) => task.id === mode.task.id ? { ...task, ...draft, date: draft.date ?? task.date } : task)
      : [...current, { ...draft, id: `preview-task-${++nextId.current}`, date: draft.date ?? TODAY, completion: null }]);
    setLastDraft(draft);
    setScenario('planned');
  };
  const remove = async () => {
    if (mode.type === 'edit') setTasks((current) => current.filter((task) => task.id !== mode.task.id));
    setScenario('planned');
  };

  let preview;
  if (scenario === 'empty' || scenario === 'planned' || scenario === 'optionals') {
    preview = (
      <TaskList
        tasks={tasks} appearance={appearance}
        onAddTask={() => { setMode({ type: 'create', kind: 'spend', defaultDate: TODAY }); setScenario('quick'); }}
        onEditTask={(task) => { setMode({ type: 'edit', task, defaultDate: TODAY }); setScenario('quick'); }}
        onToggleCompletion={() => {}}
      />
    );
  } else if (scenario === 'completed') {
    preview = (
      <TaskEditor
        mode={{ type: 'edit', task: completed, defaultDate: TODAY }} balance={5} appearance={appearance}
        createSubtaskId={createSubtaskId} onSave={save} onCancel={() => setScenario('planned')}
        onDelete={remove} onRequestUndo={() => { setTasks([{ ...completed, completion: null }]); setScenario('planned'); }}
      />
    );
  } else if (scenario === 'saving' || scenario === 'failure' || scenario === 'quick') {
    preview = (
      <QuickTaskEditor
        mode={mode} appearance={appearance} createSubtaskId={createSubtaskId}
        onSave={save} onCancel={() => setScenario('planned')} onDelete={mode.type === 'edit' ? remove : undefined}
        onOpenDetails={(initialState) => { setMode({ ...mode, initialState }); setScenario('editing'); }}
      />
    );
  } else {
    preview = (
      <TaskEditor
        mode={mode} balance={5} appearance={appearance} createSubtaskId={createSubtaskId}
        onSave={save} onCancel={() => setScenario('planned')} onDelete={mode.type === 'edit' ? remove : undefined}
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <Stack.Screen options={{ title: 'Spoon task preview' }} />
      <ScrollView horizontal contentContainerStyle={styles.controls} style={styles.controlScroll}>
        {scenarios.map((item) => (
          <Pressable
            key={item.id} accessibilityRole="button" onPress={() => chooseScenario(item.id)}
            style={[styles.scenario, { borderColor: scenario === item.id ? colors.selectedBorder : colors.border }]}
          >
            <Text style={{ color: colors.text }}>{item.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView horizontal contentContainerStyle={styles.controls} style={styles.controlScroll}>
        <Pressable accessibilityRole="button" onPress={() => { setFontScaleOverride(null); setSettings({ ...settings, textSize: 'standard' }); }} style={styles.scenario}><Text style={{ color: colors.text }}>Standard text</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setFontScaleOverride(null); setSettings({ ...settings, textSize: 'large' }); }} style={styles.scenario}><Text style={{ color: colors.text }}>Large text</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setFontScaleOverride(null); setSettings({ ...settings, textSize: 'largest' }); }} style={styles.scenario}><Text style={{ color: colors.text }}>Largest text</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setFontScaleOverride(2)} style={styles.scenario}><Text style={{ color: colors.text }}>200% text</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setSettings({ ...settings, colorScheme: 'light' })} style={styles.scenario}><Text style={{ color: colors.text }}>Light theme</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setSettings({ ...settings, colorScheme: 'dark' })} style={styles.scenario}><Text style={{ color: colors.text }}>Dark theme</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setSettings({ ...settings, colorScheme: 'highContrast' })} style={styles.scenario}><Text style={{ color: colors.text }}>High contrast</Text></Pressable>
      </ScrollView>
      <Text accessibilityLiveRegion="polite" style={[styles.status, { color: colors.secondaryText }]}>
        {scenario === 'saving' ? 'Saves stay pending for 1.5 seconds.'
          : scenario === 'failure' ? 'The next save rejects.'
            : lastDraft ? `Last save: ${lastDraft.name}` : 'Choose a scenario.'}
      </Text>
      <View style={styles.preview}>{preview}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  controlScroll: { flexGrow: 0 },
  controls: { gap: 8, padding: 12 },
  scenario: { minHeight: 44, borderWidth: 1, borderRadius: 22, justifyContent: 'center', paddingHorizontal: 14 },
  status: { paddingHorizontal: 12, paddingBottom: 8 },
  preview: { flex: 1 },
});

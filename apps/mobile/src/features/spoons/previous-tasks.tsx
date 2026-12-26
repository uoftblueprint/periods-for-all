import { useState } from 'react';
import { Text } from 'react-native';
import type { Appearance } from '@/features/settings/appearance';
import type { SpoonTask } from './contracts';
import { SetupProgress, SpoonButton, SpoonDialog } from './spoon-controls';
import { TaskRow } from './task-list';
import { getTaskUIColors } from './task-ui-colors';

export type PreviousTasksProps = {
  tasks: readonly SpoonTask[];
  appearance: Appearance;
  onMove: (tasks: readonly SpoonTask[]) => Promise<void>;
  onClose: () => void;
  setup: boolean;
};

export function PreviousTasks({ tasks, appearance, onMove, onClose, setup }: PreviousTasksProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [moving, setMoving] = useState(false);
  const [failed, setFailed] = useState(false);
  const colors = getTaskUIColors(appearance);
  const text = { color: colors.text, fontSize: 16 * appearance.fontScale };

  async function finish() {
    if (moving) return;
    setMoving(true);
    setFailed(false);
    try {
      // A partial success removes moved rows from tasks. Only retry the remaining selections.
      const chosen = tasks.filter(task => selected.includes(task.id));
      if (chosen.length) await onMove(chosen);
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setMoving(false);
    }
  }

  return (
    <SpoonDialog appearance={appearance} title={tasks.length ? 'Would you like to keep these previous tasks?' : 'Previous Tasks'}
      onClose={() => { if (!moving) onClose(); }}>
      {tasks.length === 0 && <Text style={text}>No unfinished tasks from earlier days.</Text>}
      {tasks.map(task => (
        <TaskRow key={task.id} task={task} appearance={appearance} disabled={moving}
          selected={selected.includes(task.id)}
          onToggle={() => setSelected(ids => ids.includes(task.id) ? ids.filter(id => id !== task.id) : [...ids, task.id])} />
      ))}
      {failed && <Text accessibilityRole="alert" style={[text, { color: colors.error }]}>Couldn’t move all selected tasks. Try again.</Text>}
      {setup && <SetupProgress appearance={appearance} step={2} />}
      <SpoonButton primary label={moving ? 'Moving…' : failed ? 'Retry' : 'Finish'} appearance={appearance} disabled={moving} onPress={finish} />
    </SpoonDialog>
  );
}

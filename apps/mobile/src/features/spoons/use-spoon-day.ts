// S4-09: today's spoon day for one account's store, and every change to it.
// Screens (S4-03/04) only get data and callbacks; this hook owns the store calls,
// operation IDs, revision checks and "is it still today?".
import { useEffect, useRef, useState } from 'react';
import { localToday } from '@/features/health/health-routes';
import {
  SpoonStoreError, type SpoonDay, type SpoonStore, type SpoonTask, type SpoonTaskDraft,
} from '@/features/spoons/contracts';
import { useToday } from '@/features/spoons/use-today';

type Request = { key: string; operationId: string; sourceRevision?: number };

let idCount = 0;
/** A new unique ID (for operations and subtasks). */
export function newId(): string {
  idCount += 1;
  return `${Date.now().toString(36)}-${idCount}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useSpoonDay(store: SpoonStore) {
  const [today, refreshToday] = useToday();
  const [day, setDay] = useState<SpoonDay | null>(null); // null while loading
  const [previousTasks, setPreviousTasks] = useState<readonly SpoonTask[]>([]); // unfinished, earlier days
  const [previousStatus, setPreviousStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // The change being sent. Retrying the same change reuses its operation ID, so it never applies twice.
  const pending = useRef<Request | null>(null);

  // Load today's day. A result for an older day or attempt is ignored.
  useEffect(() => {
    let active = true;
    setDay(null);
    setLoadError(false);
    store.getDay(today).then(
      (loaded) => { if (active) setDay(loaded); },
      () => { if (active) setLoadError(true); },
    );
    // Earlier unfinished tasks are optional: if they can't load, today still works.
    setPreviousTasks([]);
    setPreviousStatus('loading');
    store.listUnfinishedPreviousTasks(today).then(
      (tasks) => { if (active) { setPreviousTasks(tasks); setPreviousStatus('ready'); } },
      () => { if (active) setPreviousStatus('error'); },
    );
    return () => { active = false; };
  }, [store, today, attempt]);

  const reload = () => setAttempt((n) => n + 1);

  /** Sends one change for the shown day, shows the saved result and returns the saved days. Throws if it didn't save. */
  async function change(
    name: string, details: unknown, send: (current: SpoonDay, operationId: string, request: Request) => Promise<SpoonDay[]>,
    target = day,
  ): Promise<SpoonDay[]> {
    if (!target) throw new SpoonStoreError('unavailable', 'Today’s spoons are still loading.');
    // Re-read today before saving: if a new day started, show it instead of changing yesterday.
    if (localToday() !== target.date) {
      refreshToday();
      throw new SpoonStoreError('conflict', 'A new day has started.');
    }
    const key = JSON.stringify([name, target.date, target.revision, details]);
    if (pending.current?.key !== key) pending.current = { key, operationId: newId() };
    try {
      const saved = await send(target, pending.current.operationId, pending.current);
      pending.current = null;
      // Show the new copy of the day on screen; ignore it if the screen already moved to another day.
      setDay((current) => (current && saved.find((d) => d.date === current.date)) || current);
      return saved;
    } catch (error) {
      // Someone else changed this day: load the latest before the user tries again.
      if (error instanceof SpoonStoreError && error.code === 'conflict') {
        pending.current = null;
        reload();
      }
      throw error;
    }
  }

  /** The revision of another day, needed when a task is saved onto that day. */
  const revisionOf = async (date: string) => (await store.getDay(date)).revision;

  return {
    today,
    day,
    previousTasks,
    previousStatus,
    loadError,
    reload,

    setStartingEnergy: async (amount: number) => {
      await change('energy', amount, (current, operationId) =>
        store.setStartingEnergy({ date: current.date, expectedRevision: current.revision, operationId, amount }));
    },

    createTask: (draft: SpoonTaskDraft) => change('create', draft, async (current, operationId) => {
      // No date means "today, decided at save time"; a chosen date needs that day's revision.
      const date = draft.date ?? current.date;
      const expectedRevision = date === current.date ? current.revision : await revisionOf(date);
      return store.createTask({ date, expectedRevision, operationId, draft });
    }),

    updateTask: (task: SpoonTask, draft: SpoonTaskDraft) => change('update', [task.id, draft], async (current, operationId) => {
      const moving = draft.date !== undefined && draft.date !== task.date;
      return store.updateTask({
        date: task.date, expectedRevision: current.revision, taskId: task.id, operationId, draft,
        ...(moving ? { expectedDestinationRevision: await revisionOf(draft.date!) } : {}),
      });
    }),

    deleteTask: (task: SpoonTask) => change('delete', task.id, (current, operationId) =>
      store.deleteTask({ date: task.date, expectedRevision: current.revision, taskId: task.id, operationId })),

    // Each move advances today's revision. Use the returned destination for the next selection.
    moveToToday: async (tasks: readonly SpoonTask[]) => {
      let destination = day;
      for (const task of tasks) {
        const saved = await change('move', task.id, async (current, operationId, request) => {
          // Preserve the exact request if a response was lost after the server moved the task.
          request.sourceRevision ??= await revisionOf(task.date);
          return store.moveTaskToToday({
            date: task.date, expectedRevision: request.sourceRevision, taskId: task.id, operationId,
            destinationDate: current.date, expectedDestinationRevision: current.revision,
          });
        }, destination);
        destination = saved.find(item => item.date === today) ?? null;
        setPreviousTasks(items => items.filter(item => item.id !== task.id));
      }
    },

    /** Completes an unfinished task, or undoes a completed one. */
    toggleCompletion: (task: SpoonTask) => change(task.completion ? 'undo' : 'complete', task.id, (current, operationId) => {
      const input = { date: task.date, expectedRevision: current.revision, taskId: task.id, operationId };
      return task.completion ? store.undoCompletion(input) : store.completeTask(input);
    }),
  };
}

import type { SpoonDay, SpoonStore, SpoonTask, SpoonTaskMutation } from '@/features/spoons/contracts';
import { getRechargeNotice } from '@/features/spoons/recharge-notice';

// S4-06: recharge tasks show up in the same list as spend tasks. A planned
// recharge doesn't count toward the over-budget total, since it adds nothing
// until it's actually done. We don't count on it either: if you plan a nap
// but haven't taken it, your spend tasks still go over at the same point.
export function groupSpendTasks({ tasks, balance }: SpoonDay) {
  const planned: SpoonTask[] = [];
  const overBudget: SpoonTask[] = [];
  const completed: SpoonTask[] = [];
  let total = 0;
  for (const task of tasks) {
    if (task.completion) {
      completed.push(task);
    } else if (task.kind === 'recharge') {
      planned.push(task);
    } else {
      total += task.amount;
      (balance !== null && total > balance ? overBudget : planned).push(task);
    }
  }
  return { planned, overBudget, completed };
}

export function spoonCount(amount: number) {
  return `${amount} ${amount === 1 ? 'spoon' : 'spoons'}`;
}

type Action = { task: SpoonTask; input: SpoonTaskMutation };
type State = {
  day: SpoonDay | null;
  warning: Action | null;
  busy: boolean;
  error: string | null;
  canRetry: boolean;
  announcement: string;
  // S4-06: set after a capped or already-full recharge, cleared on the next tap.
  notice: string | null;
};

/** Bind one controller to a store and date. Unsubscribe when that scope changes. */
export function createSpendTaskActions(
  store: Pick<SpoonStore, 'getDay' | 'completeTask' | 'undoCompletion'>,
  date: string,
  nextId: () => string,
) {
  let state: State = {
    day: null, warning: null, busy: false, error: null, canRetry: false, announcement: '', notice: null,
  };
  let retry: (() => Promise<void>) | undefined;
  const listeners = new Set<() => void>();

  function update(changes: Partial<State>) {
    state = { ...state, ...changes };
    for (const listener of listeners) listener();
  }

  async function load(message: string | null = null) {
    try {
      update({ day: await store.getDay(date), error: message });
    } catch {
      retry = () => load(message);
      update({ error: 'Could not load today’s spoons. Try again.' });
    }
  }

  async function save(action: Action) {
    const { task, input } = action;
    const undoing = task.completion !== null;
    try {
      const [day] = await (undoing ? store.undoCompletion(input) : store.completeTask(input));
      const updated = day.tasks.find((item) => item.id === input.taskId);
      const outcome = updated && Boolean(updated.completion) !== undoing
        ? `${updated.name} ${undoing ? 'undone' : 'completed'}.`
        : 'Today’s tasks changed.';
      const balance = day.balance === null ? 'Today’s spoons are not set.' : `${spoonCount(day.balance)} left.`;
      const notice = !undoing && updated ? getRechargeNotice(updated) : null;
      update({ day, notice, announcement: [outcome, notice, balance].filter(Boolean).join(' ') });
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'conflict' || code === 'missing-task') {
        await load('Today’s tasks changed. Review them and try again.');
      } else {
        if (!code || code === 'unavailable') retry = () => save(action);
        update({ error: undoing ? 'Could not undo this task. Try again.' : 'Could not complete this task. Try again.' });
      }
    }
  }

  async function run(job: () => Promise<void>) {
    if (state.busy) return;
    retry = undefined;
    update({ busy: true, warning: null, error: null, canRetry: false, announcement: '', notice: null });
    try {
      await job();
    } finally {
      update({ busy: false, canRetry: retry !== undefined });
    }
  }

  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    load: () => run(() => load()),
    retry: () => retry && run(retry),
    cancel: () => update({ warning: null }),
    confirm() {
      const action = state.warning;
      if (action) return run(() => save(action));
    },
    toggle(taskId: string) {
      const { day } = state;
      if (!day || state.busy || state.warning || retry) return;
      // S4-06: recharge tasks go through the same complete/undo/retry path as spend tasks.
      const task = day.tasks.find((item) => item.id === taskId);
      if (!task) return;
      if (day.balance === null) {
        update({ error: 'Set today’s spoons before completing a task.' });
        return;
      }
      const action = { task, input: { date, taskId, expectedRevision: day.revision, operationId: nextId() } };
      // Only spending can go over, so recharge never gets the "Not enough spoons" popup.
      if (!task.completion && task.kind === 'spend' && task.amount > day.balance) {
        update({ warning: action, error: null });
        return;
      }
      return run(() => save(action));
    },
  };
}

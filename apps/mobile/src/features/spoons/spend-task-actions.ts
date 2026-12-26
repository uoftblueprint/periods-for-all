import type { SpoonDay, SpoonTask } from '@/features/spoons/contracts';

// S4-06: recharge tasks show up in the same list as spend tasks. A planned
// recharge doesn't count toward the over-budget total, since it adds nothing
// until it's actually done. We don't count on it either: if you plan a nap
// but haven't taken it, your spend tasks still go over at the same point.
export function groupSpendTasks({ tasks, balance }: Pick<SpoonDay, 'tasks' | 'balance'>) {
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

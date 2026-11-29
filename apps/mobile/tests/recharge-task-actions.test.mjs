import assert from 'node:assert/strict';
import test from 'node:test';
import { createSampleSpoonStore } from '../src/features/spoons/sample-spoon-store.ts';
import { createSpendTaskActions, groupSpendTasks } from '../src/features/spoons/spend-task-actions.ts';

const date = '2026-11-22';

/** Sets today's energy, creates the given tasks in order, and loads the controller. */
async function setup(balance, drafts) {
  const sample = createSampleSpoonStore({ now: () => new Date(2026, 10, 22) });
  const { store } = sample;
  let id = 0;
  const nextId = () => String(++id);
  let day = await store.getDay(date);
  const input = () => ({ date, expectedRevision: day.revision, operationId: nextId() });
  if (balance !== null) [day] = await store.setStartingEnergy({ ...input(), amount: balance });
  for (const draft of drafts) [day] = await store.createTask({ ...input(), draft });
  const actions = createSpendTaskActions(store, date, nextId);
  await actions.load();
  return { ...sample, actions, input, tasks: day.tasks };
}

const nap = (amount) => ({ kind: 'recharge', name: 'Take a nap', amount });
const chore = (amount) => ({ kind: 'spend', name: 'Laundry', amount });

test('a planned recharge sits with planned tasks and does not change energy until completed', async () => {
  const { actions, tasks } = await setup(2, [nap(3), chore(2), chore(1)]);
  const { day } = actions.getSnapshot();
  assert.equal(day.balance, 2);
  const groups = groupSpendTasks(day);
  assert.deepEqual(groups.planned.map((task) => task.id), [tasks[0].id, tasks[1].id]);
  assert.deepEqual(groups.overBudget.map((task) => task.id), [tasks[2].id]);
});

test('4/5 plus a +3 recharge reaches 5, explains the cap, and undo returns to 4', async () => {
  const { actions, tasks } = await setup(4, [nap(3)]);
  await actions.toggle(tasks[0].id);
  let state = actions.getSnapshot();
  assert.equal(state.warning, null);
  assert.equal(state.day.balance, 5);
  assert.equal(state.notice, 'Only 1 spoon was restored because you reached your daily maximum of 5.');
  assert.equal(state.announcement,
    'Take a nap completed. Only 1 spoon was restored because you reached your daily maximum of 5. 5 spoons left.');
  assert.deepEqual(groupSpendTasks(state.day).completed.map((task) => task.id), [tasks[0].id]);
  await actions.toggle(tasks[0].id);
  state = actions.getSnapshot();
  assert.equal(state.day.balance, 4);
  assert.equal(state.day.tasks[0].completion, null);
  assert.equal(state.notice, null);
  assert.equal(state.announcement, 'Take a nap undone. 4 spoons left.');
});

test('a recharge at 5/5 still completes, adds nothing, and says energy was already full', async () => {
  const { actions, tasks } = await setup(5, [nap(2)]);
  await actions.toggle(tasks[0].id);
  const state = actions.getSnapshot();
  assert.equal(state.day.balance, 5);
  assert.equal(state.day.tasks[0].completion.appliedChange, 0);
  assert.equal(state.notice, 'Your spoons were already full, so no spoons were restored.');
});

test('a recharge that fits shows no notice, and the next action clears an old one', async () => {
  const { actions, tasks } = await setup(4, [nap(3), nap(1), chore(1)]);
  await actions.toggle(tasks[0].id);
  assert.notEqual(actions.getSnapshot().notice, null);
  await actions.toggle(tasks[2].id);
  assert.equal(actions.getSnapshot().notice, null);
  await actions.toggle(tasks[1].id);
  const state = actions.getSnapshot();
  assert.equal(state.day.balance, 5);
  assert.equal(state.notice, null);
});

test('a recharge from 0 never triggers the over-budget warning', async () => {
  const { actions, tasks } = await setup(0, [nap(2)]);
  await actions.toggle(tasks[0].id);
  const state = actions.getSnapshot();
  assert.equal(state.warning, null);
  assert.equal(state.day.balance, 2);
});

test('a recharge still needs today’s spoons set first', async () => {
  const { actions, tasks, store } = await setup(null, [nap(2)]);
  actions.toggle(tasks[0].id);
  assert.match(actions.getSnapshot().error, /Set today’s spoons/);
  assert.equal((await store.getDay(date)).balance, null);
});

test('a failed recharge keeps the task, offers retry, and the retry adds energy once', async () => {
  const { actions, tasks, failNextWrite, store } = await setup(3, [nap(3)]);
  failNextWrite();
  await actions.toggle(tasks[0].id);
  let state = actions.getSnapshot();
  assert.equal(state.canRetry, true);
  assert.equal(state.notice, null);
  assert.equal(state.day.tasks[0].completion, null);
  await actions.retry();
  state = actions.getSnapshot();
  assert.equal(state.day.balance, 5);
  assert.equal(state.notice, 'Only 2 spoons were restored because you reached your daily maximum of 5.');
  assert.equal((await store.getDay(date)).effects.length, 1);
});

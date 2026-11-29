import assert from 'node:assert/strict';
import test from 'node:test';
import { createSampleSpoonStore } from '../src/features/spoons/sample-spoon-store.ts';
import { getRechargeNotice } from '../src/features/spoons/recharge-notice.ts';

const today = '2026-11-19';
const now = () => new Date(2026, 10, 19, 14);
const mutation = (operationId, expectedRevision) => ({ date: today, operationId, expectedRevision });

/** Sets today's energy, completes one task, and returns the completed task. */
async function complete(starting, kind, amount) {
  const { store } = createSampleSpoonStore({ now });
  await store.setStartingEnergy({ ...mutation('choose', 0), amount: starting });
  const [planned] = await store.createTask({ ...mutation('add', 1), draft: { name: 'Take a nap', kind, amount } });
  const [done] = await store.completeTask({ ...mutation('finish', 2), taskId: planned.tasks[0].id });
  return { store, task: done.tasks[0], day: done };
}

test('4/5 plus a +3 recharge explains that only 1 spoon was restored', async () => {
  const { task, day } = await complete(4, 'recharge', 3);
  assert.equal(day.balance, 5);
  assert.equal(
    getRechargeNotice(task),
    'Only 1 spoon was restored because you reached your daily maximum of 5.',
  );
});

test('a recharge at 5/5 still completes and explains that energy was already full', async () => {
  const { task, day } = await complete(5, 'recharge', 2);
  assert.equal(day.balance, 5);
  assert.notEqual(task.completion, null);
  assert.equal(getRechargeNotice(task), 'Your spoons were already full, so no spoons were restored.');
});

test('a +5 recharge from 2/5 uses the plural form', async () => {
  assert.equal(
    getRechargeNotice((await complete(2, 'recharge', 5)).task),
    'Only 3 spoons were restored because you reached your daily maximum of 5.',
  );
});

test('a recharge that fits in full needs no message', async () => {
  assert.equal(getRechargeNotice((await complete(2, 'recharge', 3)).task), null);
  assert.equal(getRechargeNotice((await complete(4, 'recharge', 1)).task), null);
});

test('a +0 recharge, a spend task, and a planned recharge need no message', async () => {
  assert.equal(getRechargeNotice((await complete(5, 'recharge', 0)).task), null);
  assert.equal(getRechargeNotice((await complete(1, 'spend', 3)).task), null);
  const { store } = createSampleSpoonStore({ now });
  const [planned] = await store.createTask({ ...mutation('add', 0), draft: { name: 'Nap', kind: 'recharge', amount: 3 } });
  assert.equal(getRechargeNotice(planned.tasks[0]), null);
});

test('the message uses the saved completion, so later actions do not change it', async () => {
  const { store, task } = await complete(4, 'recharge', 3);
  const [spend] = await store.createTask({ ...mutation('spend', 3), draft: { name: 'Cook', kind: 'spend', amount: 4 } });
  const [later] = await store.completeTask({ ...mutation('finish-spend', 4), taskId: spend.tasks[1].id });
  assert.equal(later.balance, 1);
  assert.equal(getRechargeNotice(later.tasks[0]), getRechargeNotice(task));
});


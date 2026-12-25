// S4-09: the Spoons route gives S4-03/04's screens the signed-in account's day, saves every
// change through that account's store, never shows another account's spoons, follows the
// new day, and asks before an unsaved task is lost.
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert, AppState } from 'react-native';
import SpoonsRoute from '@/app/spoons';
import { SpoonStoreError, type SpoonDay, type SpoonStore, type SpoonTask } from '@/features/spoons/contracts';
import { SpoonStoreProvider } from '@/features/spoons/spoon-routes';

const mockOverview = jest.fn((_p: any) => null);
const mockList = jest.fn((_p: any) => null);
const mockQuick = jest.fn((_p: any) => null);
const mockDetails = jest.fn((_p: any) => null);
const mockPrevious = jest.fn((_p: any) => null);
const mockNavigation = { dispatch: jest.fn() };
const mockBlocker: { enabled: boolean; onBlocked: ((e: any) => void) | null } = { enabled: false, onBlocked: null };

jest.mock('expo-router', () => ({ useNavigation: () => mockNavigation }));
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: (enabled: boolean, onBlocked: (e: any) => void) => { mockBlocker.enabled = enabled; mockBlocker.onBlocked = onBlocked; },
}));
jest.mock('@/features/settings/settings-provider', () => ({
  useSettings: () => ({ settings: require('@/foundation/contracts').defaultSettings }),
}));
// The other tickets' screens become recorders, so these tests check only the wiring.
jest.mock('@/features/spoons/spoon-overview', () => ({ SpoonOverview: (p: any) => mockOverview(p) }));
jest.mock('@/features/spoons/task-list', () => ({ TaskList: (p: any) => mockList(p) }));
jest.mock('@/features/spoons/quick-task-editor', () => ({ QuickTaskEditor: (p: any) => mockQuick(p) }));
jest.mock('@/features/spoons/task-editor', () => ({ TaskEditor: (p: any) => mockDetails(p) }));
jest.mock('@/features/spoons/previous-tasks', () => ({ PreviousTasks: (p: any) => mockPrevious(p) }));

const TODAY = '2026-12-03';
const last = (mock: jest.Mock<any>) => mock.mock.calls.at(-1)![0] as any;
const day = (date: string, fields: Partial<SpoonDay> = {}): SpoonDay => ({
  date, startingEnergy: null, balance: null, revision: 0, tasks: [], effects: [], ...fields,
});
const task = (fields: Partial<SpoonTask> = {}): SpoonTask => ({
  id: 'walk', date: TODAY, name: 'Walk', kind: 'spend', amount: 2, completion: null, ...fields,
});

/** A fake store; each method can be replaced per test. Saves fail loudly unless a test sets them. */
function fakeStore(overrides: Partial<SpoonStore> = {}): SpoonStore {
  const notSet = async (): Promise<never> => { throw new Error('not set in this test'); };
  return {
    getDay: jest.fn(async (date: string) => day(date)),
    listUnfinishedPreviousTasks: jest.fn(async () => []),
    setStartingEnergy: jest.fn(notSet), createTask: jest.fn(notSet), updateTask: jest.fn(notSet),
    deleteTask: jest.fn(notSet), completeTask: jest.fn(notSet), undoCompletion: jest.fn(notSet),
    moveTaskToToday: jest.fn(notSet),
    ...overrides,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => { resolve = res; });
  return { promise, resolve };
}

function renderRoute(userId: string | null, createStore: (userId: string) => Promise<SpoonStore>) {
  const ui = (id: string | null) => (
    <SpoonStoreProvider userId={id} createStore={createStore}><SpoonsRoute /></SpoonStoreProvider>
  );
  const view = render(ui(userId));
  return { switchTo: (id: string | null) => view.rerender(ui(id)) };
}
const open = async (store: SpoonStore) => {
  renderRoute('user-a', async () => store);
  await waitFor(() => expect(last(mockOverview).day).not.toBeNull());
};

let sendAppState: (state: string) => void;
beforeEach(() => {
  jest.clearAllMocks();
  mockBlocker.enabled = false;
  mockBlocker.onBlocked = null;
  jest.useFakeTimers({ now: new Date(2026, 11, 3, 10), doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_t: string, fn: (s: string) => void) => {
    sendAppState = fn;
    return { remove: jest.fn() };
  }) as any);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

// ---- Loading and accounts ----
test("loads today's day for the signed-in account; unanswered stays null, not zero", async () => {
  const store = fakeStore();
  await open(store);
  expect(store.getDay).toHaveBeenCalledWith(TODAY);
  expect(last(mockOverview).day).toEqual(day(TODAY));
  expect(last(mockList).tasks).toEqual([]);
});

test('a failed load tells the overview, never shows an empty day, and Try again reloads', async () => {
  const getDay = jest.fn<SpoonStore['getDay']>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(day(TODAY, { startingEnergy: 3, balance: 3, revision: 1 }));
  renderRoute('user-a', async () => fakeStore({ getDay }));
  await waitFor(() => expect(last(mockOverview).loadError).toBe(true));
  expect(last(mockOverview).day).toBeNull();
  expect(mockList).not.toHaveBeenCalled();

  act(() => { last(mockOverview).onRetryLoad(); });
  await waitFor(() => expect(last(mockOverview).day?.balance).toBe(3));
});

test('if the store cannot be opened, show an error and let the user retry', async () => {
  const createStore = jest.fn<(userId: string) => Promise<SpoonStore>>()
    .mockRejectedValueOnce(new Error('backend not connected'))
    .mockResolvedValueOnce(fakeStore());
  renderRoute('user-a', createStore);
  expect(await screen.findByText('We couldn’t open your spoons.')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Try again'));
  await waitFor(() => expect(last(mockOverview).day).not.toBeNull());
});

test("switching account never shows the previous account's spoons, even a late answer", async () => {
  const lateA = deferred<SpoonDay>();
  const storeA = fakeStore({ getDay: jest.fn(() => lateA.promise) });
  const storeB = fakeStore({ getDay: jest.fn(async (date: string) => day(date, { startingEnergy: 4, balance: 4, revision: 1 })) });
  const route = renderRoute('user-a', async (id) => (id === 'user-a' ? storeA : storeB));
  await waitFor(() => expect(storeA.getDay).toHaveBeenCalled());

  route.switchTo('user-b');
  await waitFor(() => expect(last(mockOverview).day?.balance).toBe(4));
  await act(async () => { lateA.resolve(day(TODAY, { startingEnergy: 1, balance: 1, revision: 1 })); });
  expect(mockOverview.mock.calls.every(([p]: any[]) => p.day?.balance !== 1)).toBe(true);
});

test('signing out clears the spoons from the screen', async () => {
  const route = renderRoute('user-a', async () => fakeStore());
  await waitFor(() => expect(mockOverview).toHaveBeenCalled());
  mockOverview.mockClear();
  route.switchTo(null);
  expect(screen.getByText('Sign in to see your spoons.')).toBeTruthy();
  expect(mockOverview).not.toHaveBeenCalled();
});

test('reopening the app on a new day loads the new, unanswered day', async () => {
  const store = fakeStore({
    getDay: jest.fn(async (date: string) => (date === TODAY ? day(date, { startingEnergy: 2, balance: 2, revision: 1 }) : day(date))),
  });
  await open(store);
  expect(last(mockOverview).day.balance).toBe(2);

  act(() => { sendAppState('background'); });
  jest.setSystemTime(new Date(2026, 11, 4, 8)); // overnight
  act(() => { sendAppState('active'); });
  await waitFor(() => expect(last(mockOverview).day?.date).toBe('2026-12-04'));
  expect(last(mockOverview).day.balance).toBeNull();
});

// ---- Starting energy (S4-03) ----
test('choosing energy saves it for the shown day and shows the saved day', async () => {
  const saved = day(TODAY, { startingEnergy: 3, balance: 3, revision: 1 });
  const store = fakeStore({ setStartingEnergy: jest.fn(async () => [saved]) });
  await open(store);

  await act(async () => { await last(mockOverview).onSaveStartingEnergy(3); });
  expect(store.setStartingEnergy).toHaveBeenCalledWith({
    date: TODAY, expectedRevision: 0, amount: 3, operationId: expect.any(String),
  });
  expect(last(mockOverview).day).toEqual(saved);
});

test('Retry after a failed save resends the same operation ID; a different choice gets a new one', async () => {
  const setStartingEnergy = jest.fn<SpoonStore['setStartingEnergy']>()
    .mockRejectedValue(new SpoonStoreError('unavailable', 'Could not save your spoons.'));
  await open(fakeStore({ setStartingEnergy }));
  const save = (amount: number) => act(async () => { await expect(last(mockOverview).onSaveStartingEnergy(amount)).rejects.toThrow(); });

  await save(3);
  await save(3); // the overview's Retry
  await save(4); // the user picked something else
  const ids = setStartingEnergy.mock.calls.map(([input]) => input.operationId);
  expect(ids[0]).toBe(ids[1]);
  expect(ids[2]).not.toBe(ids[0]);
});

test('if someone else changed the day, the save fails and the latest day is loaded', async () => {
  const getDay = jest.fn<SpoonStore['getDay']>()
    .mockResolvedValueOnce(day(TODAY))
    .mockResolvedValueOnce(day(TODAY, { startingEnergy: 5, balance: 5, revision: 1 }));
  const setStartingEnergy = jest.fn<SpoonStore['setStartingEnergy']>()
    .mockRejectedValue(new SpoonStoreError('conflict', 'This day changed. Reload it and try again.'));
  await open(fakeStore({ getDay, setStartingEnergy }));

  await act(async () => { await expect(last(mockOverview).onSaveStartingEnergy(2)).rejects.toThrow(); });
  await waitFor(() => expect(last(mockOverview).day?.balance).toBe(5));
});

test('a save after midnight (app never closed) moves to the new day instead of changing yesterday', async () => {
  const store = fakeStore();
  await open(store);
  jest.setSystemTime(new Date(2026, 11, 4, 0, 5));

  await act(async () => { await expect(last(mockOverview).onSaveStartingEnergy(3)).rejects.toThrow(); });
  expect(store.setStartingEnergy).not.toHaveBeenCalled();
  await waitFor(() => expect(last(mockOverview).day?.date).toBe('2026-12-04'));
});

// ---- Tasks (S4-04) ----
test('adding a task opens the quick editor for today and saves through the store', async () => {
  const added = day(TODAY, { revision: 1, tasks: [task()] });
  const store = fakeStore({ createTask: jest.fn(async () => [added]) });
  await open(store);

  act(() => { last(mockList).onAddTask(); });
  expect(last(mockQuick).mode).toEqual({ type: 'create', kind: 'spend', defaultDate: TODAY });
  const draft = { name: 'Walk', kind: 'spend' as const, amount: 2 };
  await act(async () => { await last(mockQuick).onSave(draft); });

  expect(store.createTask).toHaveBeenCalledWith({ date: TODAY, expectedRevision: 0, draft, operationId: expect.any(String) });
  expect(last(mockList).tasks).toEqual([task()]); // editor closed, list shows the saved task
});

test('More details keeps the typed draft and shows the balance', async () => {
  await open(fakeStore({ getDay: jest.fn(async (date: string) => day(date, { startingEnergy: 4, balance: 4, revision: 1 })) }));
  act(() => { last(mockList).onAddTask(); });
  const typed = { name: 'Half typed', amount: 3 };
  act(() => { last(mockQuick).onOpenDetails(typed); });
  expect(last(mockDetails).mode.initialState).toBe(typed);
  expect(last(mockDetails).balance).toBe(4);
});

test('a failed task save keeps the editor open so it can retry', async () => {
  const store = fakeStore({ createTask: jest.fn(async () => { throw new SpoonStoreError('unavailable', 'offline'); }) });
  await open(store);
  act(() => { last(mockList).onAddTask(); });
  await act(async () => { await expect(last(mockQuick).onSave({ name: 'Walk', kind: 'spend', amount: 1 })).rejects.toThrow(); });
  expect(last(mockQuick).mode.type).toBe('create'); // still editing
});

test('moving a task to another day sends that day’s revision too', async () => {
  const walk = task();
  const store = fakeStore({
    getDay: jest.fn(async (date: string) => (date === TODAY ? day(date, { revision: 2, tasks: [walk] }) : day(date, { revision: 7 }))),
    updateTask: jest.fn(async () => [day(TODAY, { revision: 3 }), day('2026-12-05', { revision: 8 })]),
  });
  await open(store);
  act(() => { last(mockList).onEditTask(walk); });
  const draft = { name: 'Walk', kind: 'spend' as const, amount: 2, date: '2026-12-05' };
  await act(async () => { await last(mockQuick).onSave(draft); });

  expect(store.updateTask).toHaveBeenCalledWith({
    date: TODAY, expectedRevision: 2, taskId: 'walk', draft, expectedDestinationRevision: 7, operationId: expect.any(String),
  });
  expect(last(mockList).tasks).toEqual([]); // it left today
});

test('deleting a task from the editor', async () => {
  const walk = task();
  const store = fakeStore({
    getDay: jest.fn(async (date: string) => day(date, { revision: 1, tasks: [walk] })),
    deleteTask: jest.fn(async () => [day(TODAY, { revision: 2 })]),
  });
  await open(store);
  act(() => { last(mockList).onEditTask(walk); });
  await act(async () => { await last(mockQuick).onDelete(); });
  expect(store.deleteTask).toHaveBeenCalledWith({ date: TODAY, expectedRevision: 1, taskId: 'walk', operationId: expect.any(String) });
  expect(last(mockList).tasks).toEqual([]);
});

test('the checkbox completes an unfinished task and undoes a completed one', async () => {
  const done = task({ completion: { taskId: 'walk', kind: 'complete', requestedAmount: 2, appliedChange: -2, at: 'x' } });
  const store = fakeStore({
    getDay: jest.fn(async (date: string) => day(date, { startingEnergy: 3, balance: 3, revision: 1, tasks: [task()] })),
    completeTask: jest.fn(async () => [day(TODAY, { startingEnergy: 3, balance: 1, revision: 2, tasks: [done] })]),
    undoCompletion: jest.fn(async () => [day(TODAY, { startingEnergy: 3, balance: 3, revision: 3, tasks: [task()] })]),
  });
  await open(store);

  await act(async () => { await last(mockList).onToggleCompletion(task()); });
  expect(store.completeTask).toHaveBeenCalledWith({ date: TODAY, expectedRevision: 1, taskId: 'walk', operationId: expect.any(String) });
  expect(last(mockOverview).day.balance).toBe(1);

  await act(async () => { await last(mockList).onToggleCompletion(done); });
  expect(store.undoCompletion).toHaveBeenCalled();
  expect(last(mockOverview).day.balance).toBe(3);
});

test('completing before energy is set shows a clear message, not a fake success', async () => {
  const store = fakeStore({
    getDay: jest.fn(async (date: string) => day(date, { tasks: [task()] })),
    completeTask: jest.fn(async () => { throw new SpoonStoreError('unanswered-energy', 'Set starting energy first.'); }),
  });
  await open(store);
  await act(async () => { await last(mockList).onToggleCompletion(task()); });
  expect(screen.getByText('Set today’s spoons before completing a task.')).toBeTruthy();
  expect(last(mockList).tasks[0].completion).toBeNull();
});

// ---- Leaving with an unsaved task ----
test('with no editor open, back is not blocked', async () => {
  await open(fakeStore());
  expect(mockBlocker.enabled).toBe(false);
});

test('leaving with an editor open asks first: Keep editing stays, Discard leaves', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await open(fakeStore());
  act(() => { last(mockList).onAddTask(); });
  expect(mockBlocker.enabled).toBe(true);

  act(() => { mockBlocker.onBlocked!({ data: { action: { type: 'GO_BACK' } } }); });
  const [title, , buttons] = alert.mock.calls[0] as any;
  expect(title).toBe('Discard this task?');
  expect(mockNavigation.dispatch).not.toHaveBeenCalled();

  act(() => { buttons.find((b: any) => b.text === 'Keep editing').onPress?.(); });
  expect(last(mockQuick).mode.type).toBe('create'); // still editing

  act(() => { buttons.find((b: any) => b.text === 'Discard').onPress(); });
  await waitFor(() => expect(mockNavigation.dispatch).toHaveBeenCalledWith({ type: 'GO_BACK' }));
});

// ---- Over budget (S4-05) ----
test('completing a spend that costs more than what is left asks first: Cancel changes nothing, Continue completes', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const laundry = task({ id: 'laundry', name: 'Laundry', amount: 3 });
  const store = fakeStore({
    getDay: jest.fn(async (date: string) => day(date, { startingEnergy: 1, balance: 1, revision: 1, tasks: [laundry] })),
    completeTask: jest.fn(async () => [day(TODAY, { startingEnergy: 1, balance: 0, revision: 2 })]),
  });
  await open(store);

  act(() => { last(mockList).onToggleCompletion(laundry); });
  const [title, message, buttons] = alert.mock.calls[0] as any;
  expect(title).toBe('Not enough spoons');
  expect(message).toBe('Laundry costs 3 spoons. You have 1 spoon left. If you continue, you’ll have 0 spoons left.');
  act(() => { buttons.find((b: any) => b.text === 'Cancel').onPress?.(); });
  expect(store.completeTask).not.toHaveBeenCalled();

  await act(async () => { buttons.find((b: any) => b.text === 'Continue').onPress(); });
  await waitFor(() => expect(store.completeTask).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(last(mockOverview).day.balance).toBe(0));
});

test('a spend that fits, a recharge, and an undo never ask', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const fits = task({ amount: 1 });
  const store = fakeStore({
    getDay: jest.fn(async (date: string) => day(date, { startingEnergy: 2, balance: 2, revision: 1, tasks: [fits] })),
    completeTask: jest.fn(async () => [day(TODAY, { startingEnergy: 2, balance: 1, revision: 2 })]),
  });
  await open(store);
  await act(async () => { last(mockList).onToggleCompletion(fits); });
  await waitFor(() => expect(store.completeTask).toHaveBeenCalled());
  expect(alert).not.toHaveBeenCalled();
});

// ---- Previous tasks (S4-07) ----
test("earlier unfinished tasks are shown and moving one uses both days' current revisions", async () => {
  const old = task({ id: 'plants', name: 'Water plants', date: '2026-12-01' });
  const store = fakeStore({
    getDay: jest.fn(async (date: string) => (date === TODAY ? day(date, { revision: 2 }) : day(date, { revision: 5, tasks: [old] }))),
    listUnfinishedPreviousTasks: jest.fn(async () => [old]),
    moveTaskToToday: jest.fn(async () => [day('2026-12-01', { revision: 6 }), day(TODAY, { revision: 3, tasks: [{ ...old, date: TODAY }] })]),
  });
  await open(store);
  await waitFor(() => expect(last(mockPrevious).tasks).toEqual([old]));
  expect(store.listUnfinishedPreviousTasks).toHaveBeenCalledWith(TODAY);

  // S4-07 sends its own request (with revision 0 for the old day); the route uses the real revisions.
  await act(async () => {
    await last(mockPrevious).onMove({ date: old.date, operationId: 'x', expectedRevision: 0, taskId: 'plants',
      destinationDate: TODAY, expectedDestinationRevision: 2 });
  });
  expect(store.moveTaskToToday).toHaveBeenCalledWith({
    date: '2026-12-01', expectedRevision: 5, taskId: 'plants', operationId: expect.any(String),
    destinationDate: TODAY, expectedDestinationRevision: 2,
  });
  expect(last(mockPrevious).tasks).toEqual([]);
  expect(last(mockList).tasks.map((t: SpoonTask) => t.id)).toEqual(['plants']);
});

test('if earlier tasks fail to load, today still works', async () => {
  const store = fakeStore({ listUnfinishedPreviousTasks: jest.fn(async () => { throw new Error('offline'); }) });
  await open(store);
  expect(last(mockPrevious).tasks).toEqual([]);
  expect(last(mockOverview).day).toEqual(day(TODAY));
});

// ---- Capped recharge (S4-06) ----
const restoredBy = (applied: number) => task({ id: 'nap', name: 'Nap', kind: 'recharge', amount: 3,
  completion: { taskId: 'nap', kind: 'complete', requestedAmount: 3, appliedChange: applied, at: 'x' } });

test.each([
  [4, 1, 'Only 1 spoon was restored because you reached your daily maximum of 5.'],
  [5, 0, 'Your spoons were already full, so no spoons were restored.'],
])('a recharge at %i spoons explains what was restored', async (balance, applied, message) => {
  const nap = task({ id: 'nap', name: 'Nap', kind: 'recharge', amount: 3 });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await open(fakeStore({
    getDay: jest.fn(async (date: string) => day(date, { startingEnergy: balance, balance, revision: 1, tasks: [nap] })),
    completeTask: jest.fn(async () => [day(TODAY, { startingEnergy: balance, balance: 5, revision: 2, tasks: [restoredBy(applied)] })]),
  }));
  await act(async () => { last(mockList).onToggleCompletion(nap); });
  expect(await screen.findByText(message)).toBeTruthy();
  expect(alert).not.toHaveBeenCalled(); // recharges never get "Not enough spoons"
});

test('a recharge that fits in full shows no message', async () => {
  const nap = task({ id: 'nap', name: 'Nap', kind: 'recharge', amount: 3 });
  await open(fakeStore({
    getDay: jest.fn(async (date: string) => day(date, { startingEnergy: 1, balance: 1, revision: 1, tasks: [nap] })),
    completeTask: jest.fn(async () => [day(TODAY, { startingEnergy: 1, balance: 4, revision: 2, tasks: [restoredBy(3)] })]),
  }));
  await act(async () => { last(mockList).onToggleCompletion(nap); });
  await waitFor(() => expect(last(mockOverview).day.balance).toBe(4));
  expect(screen.queryByText(/restored/)).toBeNull();
});

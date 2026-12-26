import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import SpoonsRoute from '@/app/spoons';
import { localToday } from '@/features/health/health-routes';
import { shiftDay } from '@/features/health/local-date';
import { createSampleSpoonStore } from '@/features/spoons/sample-spoon-store';
import { SpoonStoreProvider } from '@/features/spoons/spoon-routes';

jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-router', () => ({ useNavigation: () => ({}) }));
jest.mock('expo-router/react-navigation', () => ({ usePreventRemove: jest.fn() }));
jest.mock('@/features/settings/settings-provider', () => ({
  useSettings: () => ({ settings: require('@/foundation/contracts').defaultSettings }),
}));

const press = (name: string) => fireEvent.press(screen.getByLabelText(name));
const balance = (amount: number) => screen.findByText(new RegExp(`Today’s Spoons · ${amount} Spoon`));

test('three spoons, previous tasks, bounded spend and recharge, undo and editing share one day', async () => {
  const { store } = createSampleSpoonStore({ fixture: 'previous' });
  const today = localToday();
  const yesterday = shiftDay(today, -1);
  await store.createTask({
    date: yesterday, expectedRevision: 1, operationId: 'nap',
    draft: { date: yesterday, name: 'Nap', kind: 'recharge', amount: 3 },
  });
  await store.createTask({
    date: today, expectedRevision: 0, operationId: 'laundry',
    draft: { name: 'Laundry', kind: 'spend', amount: 4 },
  });
  render(<SpoonStoreProvider userId="sample" createStore={async () => store}><SpoonsRoute /></SpoonStoreProvider>);
  await screen.findByLabelText('3 spoons');
  press('3 spoons');
  press('Continue');
  await screen.findByLabelText('Move Water plants to today');
  press('Move Water plants to today');
  press('Move Nap to today');
  press('Finish');
  await screen.findByLabelText('Mark Nap complete');
  await balance(3);
  expect(await store.listUnfinishedPreviousTasks(today)).toEqual([]);
  expect(screen.getByText('Tasks Over Today’s Spoons')).toBeTruthy();

  press('Mark Water plants complete');
  await balance(2);
  press('Mark Water plants incomplete');
  await balance(3);
  press('Mark Nap complete');
  await balance(5);
  expect(screen.getByText(/Only 2 spoons were restored/)).toBeTruthy();
  expect(screen.queryByText('Tasks Over Today’s Spoons')).toBeNull();
  press('Mark Nap incomplete');
  await balance(3);

  press('Mark Laundry complete');
  press('Cancel');
  expect((await store.getDay(today)).balance).toBe(3);
  press('Mark Laundry complete');
  press('Continue');
  await balance(0);
  press('Mark Laundry incomplete');
  await balance(3);

  press('Edit Water plants');
  fireEvent.changeText(screen.getByLabelText('Task name'), 'Water garden');
  press('Save task');
  await screen.findByLabelText('Edit Water garden');
  await balance(3);
});

test('skipping rollover keeps it available and retrying a lost response never duplicates a task', async () => {
  const { store } = createSampleSpoonStore({ fixture: 'previous' });
  const move = store.moveTaskToToday;
  const requests = jest.spyOn(store, 'moveTaskToToday').mockImplementationOnce(async input => {
    await move(input);
    throw new Error('Response lost');
  });
  render(<SpoonStoreProvider userId="sample" createStore={async () => store}><SpoonsRoute /></SpoonStoreProvider>);
  await screen.findByLabelText('None');
  press('None');
  press('Continue');
  await screen.findByLabelText('Finish');
  press('Finish');
  expect(requests).not.toHaveBeenCalled();
  press('Previous Tasks');
  press('Move Water plants to today');
  press('Finish');
  await screen.findByLabelText('Retry');
  press('Retry');
  await waitFor(() => expect(screen.getAllByText('Water plants')).toHaveLength(1));
  await screen.findByLabelText('Edit Water plants');
  expect(requests.mock.calls[1]).toEqual(requests.mock.calls[0]);
  await balance(0);
});

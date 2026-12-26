import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { PreviousTasks, type PreviousTasksProps } from '@/features/spoons/previous-tasks';
import { getAppearance } from '@/features/settings/appearance';
import { defaultSettings } from '@/foundation/contracts';
import type { SpoonTask } from '@/features/spoons/contracts';

const appearance = getAppearance(defaultSettings);
const tasks: SpoonTask[] = [
  { id: 't1', date: '2026-11-24', name: 'Change bedsheets', kind: 'spend', amount: 3, completion: null },
  { id: 't2', date: '2026-11-24', name: 'Rest', kind: 'recharge', amount: 1, completion: null },
];
function setup() {
  const onMove = jest.fn<PreviousTasksProps['onMove']>().mockResolvedValue(undefined);
  const onClose = jest.fn();
  const view = (items: SpoonTask[]) => <PreviousTasks tasks={items} appearance={appearance} onMove={onMove} onClose={onClose} setup />;
  const { rerender } = render(view(tasks));
  return { onMove, onClose, update: (items: SpoonTask[]) => rerender(view(items)) };
}
const press = (name: string) => fireEvent.press(screen.getByLabelText(name));

test('the second step shows both kinds and only moves checked tasks on Finish', async () => {
  const { onMove, onClose } = setup();
  expect(screen.getByLabelText('Step 2 of 2')).toBeTruthy();
  expect(screen.getByText('-3 spoons')).toBeTruthy();
  expect(screen.getByText('+1 spoon')).toBeTruthy();
  press('Move Rest to today');
  press('Move Change bedsheets to today');
  press('Move Rest to today');
  expect(onMove).not.toHaveBeenCalled();
  press('Finish');
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(onMove).toHaveBeenCalledWith([tasks[0]]);
});

test('skipping previous tasks makes no writes', () => {
  const { onMove, onClose } = setup();
  press('Finish');
  expect(onMove).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('retry keeps the selection and skips rows already moved', async () => {
  const { onMove, onClose, update } = setup();
  onMove.mockRejectedValueOnce(new Error('offline'));
  press('Move Change bedsheets to today');
  press('Move Rest to today');
  press('Finish');
  await screen.findByRole('alert');
  expect(onClose).not.toHaveBeenCalled();
  update([tasks[1]]);
  press('Retry');
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(onMove.mock.calls).toEqual([[tasks], [[tasks[1]]]]);
});

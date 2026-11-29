import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SpoonOverview } from '@/features/spoons/spoon-overview';
import type { SpoonDay } from '@/features/spoons/contracts';
import { getAppearance } from '@/features/settings/appearance';
import { defaultSettings } from '@/foundation/contracts';

const appearance = getAppearance(defaultSettings);
const day: SpoonDay = { date: '2026-11-22', startingEnergy: null, balance: null, revision: 0, tasks: [], effects: [] };
const save = () => jest.fn<(amount: number) => Promise<void>>().mockResolvedValue(undefined);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('a failed load offers a retry and clears the alert when loading resumes', () => {
    const onRetryLoad = jest.fn<() => void>();
    const view = (loadError: boolean) => <SpoonOverview appearance={appearance} day={null}
        loadError={loadError} onRetryLoad={onRetryLoad} onSaveStartingEnergy={save()} />;
    const { rerender } = render(view(true));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByText(/Loading today's spoons/)).toBeNull();
    press('Try again');
    expect(onRetryLoad).toHaveBeenCalledTimes(1);
    rerender(view(false));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText(/Loading today's spoons/)).toBeTruthy();
});

test.each([0, 5])('only records %i after Continue', async amount => {
    const onSave = save();
    const view = (record: SpoonDay | null) => <SpoonOverview appearance={appearance} day={record} onSaveStartingEnergy={onSave} />;
    const { rerender } = render(view(null));
    expect(screen.getByText(/Loading today's spoons/)).toBeTruthy();
    expect(screen.queryByText('Continue')).toBeNull();
    rerender(view(day));
    expect(screen.getByRole('button', { name: 'Continue', disabled: true })).toBeTruthy();
    press('Continue');
    expect(onSave).not.toHaveBeenCalled();
    const choice = amount === 0 ? 'None' : '5 spoons';
    press(choice);
    expect(screen.getByRole('button', { name: choice, selected: true })).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
    press('Continue');
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(amount));
    rerender(view({ ...day, startingEnergy: amount, balance: amount }));
    expect(screen.queryByText('Continue')).toBeNull();
    rerender(view({ ...day, date: '2026-11-23' }));
    expect(screen.getByText('Continue')).toBeTruthy();
});

test('edit uses starting spoons, cancels a draft, and retries a failed save', async () => {
    const onSave = save().mockRejectedValueOnce(new Error('offline'));
    render(<SpoonOverview appearance={appearance} day={{ ...day, startingEnergy: 4, balance: 0 }} onSaveStartingEnergy={onSave} />);
    expect(screen.getByText(/Started with 4.*0 remaining/)).toBeTruthy();
    press('Edit Spoons');
    expect(screen.getByRole('button', { name: '4 spoons', selected: true })).toBeTruthy();
    press('2 spoons');
    press('Cancel');
    expect(onSave).not.toHaveBeenCalled();
    press('Edit Spoons');
    press('3 spoons');
    press('Save Changes');
    await screen.findByText('Retry');
    expect(screen.getByRole('button', { name: '3 spoons', selected: true })).toBeTruthy();
    press('Retry');
    await screen.findByText('Edit Spoons');
    expect(onSave.mock.calls).toEqual([[3], [3]]);
});

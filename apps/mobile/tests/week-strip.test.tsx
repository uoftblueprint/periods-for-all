// S5-01: Home's week strip shows this week's logged period days and marks today.
import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { HomeWeek, WeekStrip } from '@/features/home/week-strip';
import type { HealthStore } from '@/features/health/contracts';
import { getAppearance } from '@/features/settings/appearance';
import { defaultSettings } from '@/foundation/contracts';

const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  router: { navigate: (href: string) => mockNavigate(href) },
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, []),
}));
jest.mock('@/features/health/health-routes', () => ({
  ...(jest.requireActual('@/features/health/health-routes') as object),
  localToday: () => '2026-10-14',
}));

const appearance = getAppearance(defaultSettings);
const storeWith = (getPeriodDays: HealthStore['getPeriodDays']) => ({ getPeriodDays }) as unknown as HealthStore;

beforeEach(() => { jest.clearAllMocks(); });

test('period days get a drop and today is labelled for screen readers', () => {
  render(<WeekStrip today="2026-10-14" periodDates={['2026-10-12', '2026-10-14']} appearance={appearance} />);
  expect(screen.getByLabelText('Monday, October 12, 2026, period day')).toBeTruthy();
  expect(screen.getByLabelText('Wednesday, October 14, 2026, today, period day')).toBeTruthy();
  expect(screen.getByLabelText('Saturday, October 17, 2026')).toBeTruthy();
});

test('loads only this week, then shows it with Edit Calendar', async () => {
  const getPeriodDays = jest.fn<HealthStore['getPeriodDays']>().mockResolvedValue(['2026-10-13']);
  render(<HomeWeek store={storeWith(getPeriodDays)} appearance={appearance} />);
  expect(await screen.findByLabelText('Tuesday, October 13, 2026, period day')).toBeTruthy();
  expect(getPeriodDays).toHaveBeenCalledWith('2026-10-11', '2026-10-17');
  fireEvent.press(screen.getByRole('button', { name: 'Edit Calendar' }));
  expect(mockNavigate).toHaveBeenCalledWith('/calendar');
});

test('a failed load shows Try again instead of an empty week, and retry reloads', async () => {
  const getPeriodDays = jest.fn<HealthStore['getPeriodDays']>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue([]);
  render(<HomeWeek store={storeWith(getPeriodDays)} appearance={appearance} />);
  fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByLabelText('Wednesday, October 14, 2026, today')).toBeTruthy();
  expect(getPeriodDays).toHaveBeenCalledTimes(2);
});

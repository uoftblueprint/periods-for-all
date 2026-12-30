// S5-01: Home is the starting point for each part of the app.
import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import HomeRoute from '@/app/home';
import { localToday } from '@/features/health/health-routes';

const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({
  router: { push: (to: unknown) => mockRouter.push(to) },
  Link: ({ children }: { children: string }) => children,
}));
jest.mock('@/features/auth/auth-provider', () => ({
  useAuth: () => ({ user: { id: 'u1', email: 'demo@example.com' }, signOut: jest.fn() }),
}));
// The week strip has its own tests; here Home just needs a signed-in health store.
jest.mock('@/features/home/week-strip', () => ({ HomeWeek: () => null }));
jest.mock('@/features/health/health-routes', () => ({
  ...(jest.requireActual('@/features/health/health-routes') as object),
  RequireHealthStore: ({ children }: { children: (store: object, userId: string) => unknown }) => children({}, 'u1'),
}));
jest.mock('@/features/settings/settings-provider', () => ({
  useSettings: () => ({ settings: require('@/foundation/contracts').defaultSettings }),
}));

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => { jest.clearAllMocks(); });

test('Home opens today\'s log and period setup', () => {
  render(<HomeRoute />);
  press('How do you feel today?');
  expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/daily-log', params: { date: localToday() } });
  press('Period setup');
  expect(mockRouter.push).toHaveBeenCalledWith('/period-setup');
});

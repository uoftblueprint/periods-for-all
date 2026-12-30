// S5-01: the shared tab bar highlights the screen that is showing and moves between tabs.
import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppTabBar, showsTabBar } from '@/components/app-tab-bar';
import { getAppearance } from '@/features/settings/appearance';
import { defaultSettings } from '@/foundation/contracts';

const mockRouter = { navigate: jest.fn(), dismissTo: jest.fn() };
jest.mock('expo-router', () => ({
  router: { navigate: (href: string) => mockRouter.navigate(href), dismissTo: (href: string) => mockRouter.dismissTo(href) },
}));

const appearance = getAppearance({ ...defaultSettings, textSize: 'large' });
const tab = (name: string) => screen.getByRole('tab', { name });

beforeEach(() => { jest.clearAllMocks(); });

test('only the tab for the current screen is selected', () => {
  render(<AppTabBar pathname="/calendar" appearance={appearance} />);
  expect(tab('Calendar')).toBeSelected();
  expect(tab('Home')).not.toBeSelected();
  expect(tab('Period')).not.toBeSelected();
  // Labels follow the text size once: 14 × 1.25.
  expect(screen.getByText('Calendar')).toHaveStyle({ fontSize: 17.5, fontWeight: '700' });
});

test('tabs open their screen, Home goes back to the existing Home, and the current tab does nothing', () => {
  render(<AppTabBar pathname="/calendar" appearance={appearance} />);
  fireEvent.press(tab('Period'));
  expect(mockRouter.navigate).toHaveBeenCalledWith('/period-edit');
  fireEvent.press(tab('Home'));
  expect(mockRouter.dismissTo).toHaveBeenCalledWith('/home');
  fireEvent.press(tab('Calendar'));
  expect(mockRouter.navigate).toHaveBeenCalledTimes(1);
});

test('the tab bar shows on tab screens only, not on pushed flows', () => {
  expect(['/home', '/calendar', '/period-edit'].map(showsTabBar)).toEqual([true, true, true]);
  expect(['/daily-log', '/period-setup', '/settings', '/login'].map(showsTabBar)).toEqual([false, false, false, false]);
});

test('in the light theme the active tab uses the Figma brand red; other themes keep their palette', () => {
  const { rerender } = render(<AppTabBar pathname="/home" appearance={appearance} />);
  expect(screen.getByText('Home')).toHaveStyle({ color: '#A90D02' });
  rerender(<AppTabBar pathname="/home" appearance={getAppearance({ ...defaultSettings, colorScheme: 'dark' })} />);
  expect(screen.getByText('Home')).toHaveStyle({ color: '#ffffff' });
});

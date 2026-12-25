// S4-09: the spoon screens' "today" moves to the new day when the app is reopened.
import { afterEach, expect, jest, test } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { AppState, Text } from 'react-native';
import { useToday } from '@/features/spoons/use-today';

function ShowToday() {
  return <Text>{useToday()[0]}</Text>;
}

/** Captures the AppState listener so the test can pretend the app went to the background and back. */
function watchAppState() {
  const remove = jest.fn();
  let listener: ((state: string) => void) | null = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, fn: (state: string) => void) => {
    listener = fn;
    return { remove };
  }) as any);
  return { send: (state: string) => act(() => { listener!(state); }), remove };
}

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('shows the new day after the app comes back from the background', () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 28, 23, 50) }); // Nov 28, 11:50 pm local
  const app = watchAppState();
  render(<ShowToday />);
  expect(screen.getByText('2026-11-28')).toBeTruthy();

  app.send('background');
  jest.setSystemTime(new Date(2026, 10, 29, 8, 0)); // overnight
  expect(screen.getByText('2026-11-28')).toBeTruthy(); // nothing changes until the app is opened
  app.send('active');
  expect(screen.getByText('2026-11-29')).toBeTruthy();
});

test('stops listening when the screen closes', () => {
  const app = watchAppState();
  const view = render(<ShowToday />);
  view.unmount();
  expect(app.remove).toHaveBeenCalledTimes(1);
});

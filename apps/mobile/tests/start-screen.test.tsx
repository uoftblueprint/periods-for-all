import { expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import StartScreen from '@/app/index';

jest.mock('expo-router', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
      React.createElement(Text, { accessibilityRole: 'link', accessibilityLabel: href }, children)
    ),
  };
});

test('developer start page links to the temporary spoon task preview', () => {
  render(<StartScreen />);

  expect(screen.getByRole('link', { name: '/spoon-tasks-preview' })).toHaveTextContent(
    'Open spoon task preview (S4-09 has to remove it)',
  );
});

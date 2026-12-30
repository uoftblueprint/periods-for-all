import { expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import AppButton from '@/components/app-button';
import { getAppearance } from '@/features/settings/appearance';

test('ignores presses while busy; a normal press fires once', async () => {
  const user = userEvent.setup();
  const onBusyPress = jest.fn();
  const onNormalPress = jest.fn();

  render(
    <>
      <AppButton label="Busy" onPress={onBusyPress} busy />
      <AppButton label="Normal" onPress={onNormalPress} />
    </>
  );

  await user.press(screen.getByRole('button', { name: 'Busy' }));
  await user.press(screen.getByRole('button', { name: 'Normal' }));

  expect(onBusyPress).not.toHaveBeenCalled();
  expect(onNormalPress).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Busy' })).toBeBusy();
});
// S4-08: shared sizes. The label is scaled once by the text size setting.
test('action buttons and choice chips use the shared sizes, and labels scale once', () => {
  const appearance = getAppearance({ textSize: 'large', colorScheme: 'light', reduceMotion: false });
  render(
    <>
      <AppButton label="Done" onPress={jest.fn()} appearance={appearance} />
      <AppButton label="Headache" onPress={jest.fn()} appearance={appearance} selected={false} />
      <AppButton label="Fatigue" onPress={jest.fn()} appearance={appearance} selected />
    </>
  );
  const style = (name: string) => screen.getByRole('button', { name }).props.style;
  expect(style('Done')).toMatchObject({ minHeight: 56, minWidth: 48, borderRadius: 999 });
  expect(style('Headache')).toMatchObject({ minHeight: 48, borderWidth: 1 });
  expect(style('Fatigue')).toMatchObject({ minHeight: 48, borderWidth: 3, borderColor: appearance.colors.text });
  expect(screen.getByText('Done')).toHaveStyle({ fontSize: 20 }); // 16 × 1.25, not 16 × 1.25 × 1.25
  // Selected chips show a ✓ that screen readers skip; they announce "selected" instead.
  expect(screen.getByText('✓')).toHaveProp('accessible', false);
  expect(screen.getByRole('button', { name: 'Fatigue' })).toBeSelected();
});

test('keyboard focus shows an outline that is separate from the selected border', () => {
  const appearance = getAppearance({ textSize: 'large', colorScheme: 'light', reduceMotion: false });
  render(<AppButton label="Fatigue" onPress={jest.fn()} appearance={appearance} selected />);
  const button = () => screen.getByRole('button', { name: 'Fatigue' });
  expect(button().props.style).toMatchObject({ outlineWidth: 0, borderWidth: 3 });

  act(() => fireEvent(button(), 'focus'));
  expect(button().props.style).toMatchObject({ outlineWidth: 3, outlineColor: appearance.colors.text, borderWidth: 3 });

  act(() => fireEvent(button(), 'blur'));
  expect(button().props.style).toMatchObject({ outlineWidth: 0 });
});

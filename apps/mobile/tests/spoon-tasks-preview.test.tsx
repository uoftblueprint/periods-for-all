import { expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import SpoonTasksPreview from '@/app/spoon-tasks-preview';

jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => ({ useFonts: () => [true, null] }));

let listProps: any;
let editorProps: any;
let quickProps: any;

jest.mock('expo-router', () => ({ Stack: { Screen: () => null } }));
jest.mock('@/features/spoons/task-list', () => ({ TaskList: (props: any) => { listProps = props; return null; } }));
jest.mock('@/features/spoons/task-editor', () => ({ TaskEditor: (props: any) => { editorProps = props; return null; } }));
jest.mock('@/features/spoons/quick-task-editor', () => ({ QuickTaskEditor: (props: any) => { quickProps = props; return null; } }));

test('preview switches every required scenario without production wiring', () => {
  render(<SpoonTasksPreview />);
  expect(listProps.tasks).toEqual([]);

  fireEvent.press(screen.getByText('Planned'));
  expect(listProps.tasks).toHaveLength(1);
  fireEvent.press(screen.getByText('Filled optionals'));
  expect(listProps.tasks[0]).toEqual(expect.objectContaining({ time: '09:30', priority: 'high', notes: expect.any(String) }));

  fireEvent.press(screen.getByText('Completed blocked'));
  expect(editorProps.mode.task.completion).not.toBeNull();
  fireEvent.press(screen.getByText('Spend'));
  expect(editorProps.mode).toEqual(expect.objectContaining({ type: 'create', kind: 'spend' }));
  fireEvent.press(screen.getByText('Recharge'));
  expect(editorProps.mode).toEqual(expect.objectContaining({ type: 'create', kind: 'recharge' }));

  fireEvent.press(screen.getByText('Saving'));
  expect(quickProps.mode.type).toBe('create');
  expect(screen.getByText('Saves stay pending for 1.5 seconds.')).toBeTruthy();
  fireEvent.press(screen.getByText('Injected failure'));
  expect(screen.getByText('The next save rejects.')).toBeTruthy();
});

test('preview edits and deletes the selected unfinished task through callbacks', async () => {
  render(<SpoonTasksPreview />);
  fireEvent.press(screen.getByText('Planned'));
  act(() => listProps.onEditTask(listProps.tasks[0]));
  expect(quickProps.mode.type).toBe('edit');
  expect(quickProps.mode.task.name).toBe('Take a short walk');

  await act(async () => quickProps.onSave({ name: 'Edited walk', kind: 'spend', amount: 1 }));
  expect(listProps.tasks[0].name).toBe('Edited walk');
  act(() => listProps.onEditTask(listProps.tasks[0]));
  await act(async () => quickProps.onDelete());
  expect(listProps.tasks).toHaveLength(0);
});

test('preview can switch text size and theme for visual checks', () => {
  render(<SpoonTasksPreview />);
  fireEvent.press(screen.getByText('Largest text'));
  expect(listProps.appearance.fontScale).toBe(1.75);
  fireEvent.press(screen.getByText('Dark theme'));
  expect(listProps.appearance.colors.background).toBe('#000000');
});

test('failed preview save does not report a successful save', async () => {
  render(<SpoonTasksPreview />);
  fireEvent.press(screen.getByText('Injected failure'));
  await act(async () => {
    await expect(quickProps.onSave({ name: 'Unsaved', kind: 'spend', amount: 1 })).rejects.toThrow();
  });
  fireEvent.press(screen.getByText('Empty'));
  expect(screen.queryByText('Last save: Unsaved')).toBeNull();
});

import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { OnboardingFonts } from '@/constants/theme';
import type { Appearance } from '@/features/settings/appearance';
import type { TaskDraftSubtask } from '@/features/spoons/task-editor-state';
import { getTaskUIColors } from '@/features/spoons/task-ui-colors';

const subtasksIcon = require('@/assets/images/task-icons/subtasks.png');

export type SubtaskEditorProps = {
  subtasks: readonly TaskDraftSubtask[];
  appearance: Appearance;
  createSubtaskId: () => string;
  onAdd: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onCheck: (id: string, done: boolean) => void;
  onRemove: (id: string) => void;
  errors?: Readonly<Record<string, string>>;
  disabled?: boolean;
};

export function SubtaskEditor({
  subtasks, appearance, createSubtaskId, onAdd, onRename, onCheck, onRemove,
  errors = {}, disabled = false,
}: SubtaskEditorProps) {
  const colors = getTaskUIColors(appearance);
  const add = () => onAdd(createSubtaskId());
  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: colors.secondaryText, fontSize: 14 * appearance.fontScale }]}>Subtasks</Text>
      <View style={[styles.subtaskBox, { borderColor: appearance.colors.background === '#FFFFFF' ? colors.text : '#B9AB95', backgroundColor: colors.field }]}>
      {subtasks.map((subtask, index) => {
        const name = subtask.name.trim() || `subtask ${index + 1}`;
        return (
          <View key={subtask.id} style={styles.item}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={`Mark ${name} ${subtask.done ? 'incomplete' : 'complete'}`}
              accessibilityState={{ checked: subtask.done, disabled }}
              disabled={disabled}
              onPress={() => onCheck(subtask.id, !subtask.done)}
              style={styles.squareAction}
            >
              <Text style={{ color: colors.text, fontSize: 18 }}>{subtask.done ? '☑' : '□'}</Text>
            </Pressable>
            <View style={styles.inputColumn}>
              <TextInput
                accessibilityLabel={`Subtask ${index + 1}`}
                value={subtask.name}
                onChangeText={(value) => onRename(subtask.id, value)}
                editable={!disabled}
                multiline
                placeholder="Subtask name"
                placeholderTextColor={colors.secondaryText}
                style={[
                  styles.input,
                  { color: colors.text, borderColor: errors[subtask.id] ? colors.error : 'transparent', fontSize: 16 * appearance.fontScale },
                ]}
              />
              {errors[subtask.id] && (
                <Text accessibilityRole="alert" style={{ color: colors.error }}>{errors[subtask.id]}</Text>
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${name}`}
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={() => onRemove(subtask.id)}
              style={styles.squareAction}
            >
              <Text style={{ color: disabled ? colors.disabled : colors.error, fontSize: 20 }}>×</Text>
            </Pressable>
          </View>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={subtasks.length === 0 ? 'Break down your task' : 'Add subtask'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={add}
        style={styles.addButton}
      >
        <Image source={subtasksIcon} style={styles.addIcon} />
        <Text style={{ color: disabled ? colors.disabled : colors.text, fontSize: 16 * appearance.fontScale }}>
          {subtasks.length === 0 ? 'Break down your task' : 'Add subtask'}
        </Text>
      </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  heading: { fontFamily: OnboardingFonts.regular },
  subtaskBox: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, padding: 8, gap: 4, minHeight: 80, justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  inputColumn: { flex: 1, gap: 4 },
  input: {
    minHeight: 36, borderWidth: 1, borderRadius: 4,
    paddingHorizontal: 4, paddingVertical: 4, textAlignVertical: 'top',
  },
  squareAction: {
    width: 36, height: 36, borderRadius: 4,
    alignItems: 'center', justifyContent: 'center',
  },
  addButton: {
    minHeight: 60, flexDirection: 'row', gap: 6, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16,
  },
  addIcon: { width: 24, height: 24 },
});

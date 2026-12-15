import { noOutline } from '../components/webStyles';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { Chip, PRIORITY_LABEL, PressableScale, priorityColor } from '../components/ui';
import type { Priority } from '../store/types';
import { useTheme } from '../theme';
import { DateKey, addDays } from '../utils/date';

interface Props {
  visible: boolean;
  onClose: () => void;
  today: DateKey;
  /** Pre-selected due date (Today tab → today, All Tasks → none) */
  defaultDue: DateKey | null;
  onAdd: (title: string, due: DateKey | null, priority: Priority) => void;
}

export function QuickAddSheet({ visible, onClose, today, defaultDue, onAdd }: Props) {
  const t = useTheme();
  const [title, setTitle] = useState('');
  const [due, setDue] = useState<DateKey | null>(defaultDue);
  const [priority, setPriority] = useState<Priority>(0);
  const submitting = useRef(false);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Reset the form each time the sheet opens (adjusting state during render).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setTitle('');
      setDue(defaultDue);
      setPriority(0);
    }
  }

  useEffect(() => {
    if (!visible) return;
    submitting.current = false;
    // Focus after the sheet starts sliding in so the keyboard opens immediately.
    const id = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(id);
  }, [visible]);

  const tomorrow = addDays(today, 1);
  const canAdd = title.trim().length > 0;

  const submit = () => {
    // Guard against double submission (Enter + button, or repeated taps).
    if (!canAdd || submitting.current) return;
    submitting.current = true;
    onAdd(title.trim(), due, priority);
    onClose();
  };

  const pColor = priorityColor(t, priority);

  return (
    <Sheet visible={visible} onClose={onClose} accessibilityLabel="New task">
      <TextInput
        ref={inputRef}
        value={title}
        onChangeText={setTitle}
        placeholder="What do you need to do?"
        placeholderTextColor={t.faint}
        style={[styles.input, noOutline, { color: t.text }]}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={submit}
        autoFocus
        maxLength={200}
        accessibilityLabel="Task title"
      />
      <View style={styles.row}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.chips} style={{ flex: 1 }}>
        <Chip
          label="Today"
          icon="today-outline"
          selected={due === today}
          onPress={() => setDue(due === today ? null : today)}
        />
        <Chip
          label="Tomorrow"
          icon="sunny-outline"
          selected={due === tomorrow}
          onPress={() => setDue(due === tomorrow ? null : tomorrow)}
        />
        <Chip
          label={priority ? PRIORITY_LABEL[priority] : ''}
          icon={priority ? 'flag' : 'flag-outline'}
          selected={priority > 0}
          color={pColor}
          softColor={t.card2}
          accessibilityLabel={`Priority: ${PRIORITY_LABEL[priority]}. Tap to change`}
          onPress={() => setPriority(((priority + 1) % 4) as Priority)}
        />
        </ScrollView>
        <PressableScale
          onPress={submit}
          disabled={!canAdd}
          accessibilityRole="button"
          accessibilityLabel="Add task"
          accessibilityState={{ disabled: !canAdd }}
          style={[styles.add, { backgroundColor: t.accent, opacity: canAdd ? 1 : 0.35 }]}
        >
          <Text style={styles.addText}>Add</Text>
        </PressableScale>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { fontSize: 19, fontWeight: '500', paddingVertical: 8, paddingHorizontal: 2, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chips: { gap: 8, paddingRight: 4 },
  add: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, minHeight: 40, justifyContent: 'center' },
  addText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});

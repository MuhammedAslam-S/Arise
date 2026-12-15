import { Ionicons } from '@expo/vector-icons';
import { noOutline } from '../components/webStyles';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CalendarPicker } from '../components/CalendarPicker';
import { Sheet } from '../components/Sheet';
import { Chip, PRIORITY_LABEL, SecondaryButton, priorityColor } from '../components/ui';
import type { Priority, Task } from '../store/types';
import { useTheme } from '../theme';
import { DateKey, addDays, relativeLabel } from '../utils/date';

interface Props {
  task: Task | null;
  today: DateKey;
  onClose: () => void;
  onChange: (id: string, patch: Partial<Task>) => void;
  onDelete: (task: Task) => void;
}

/** Editing uses the same sheet as quick add. Every change is saved immediately. */
export function EditTaskSheet({ task, today, onClose, onChange, onDelete }: Props) {
  const t = useTheme();
  const [snapshot, setSnapshot] = useState<Task | null>(task);
  const [title, setTitle] = useState(task?.title ?? '');
  const [showCal, setShowCal] = useState(false);

  // Keep the last task around so the closing animation still has content;
  // reset the form when a different task is opened.
  if (task && task !== snapshot) {
    if (task.id !== snapshot?.id) {
      setTitle(task.title);
      setShowCal(false);
    }
    setSnapshot(task);
  }

  const commitTitle = () => {
    const s = snapshot;
    if (!s) return;
    const v = title.trim();
    if (v && v !== s.title) onChange(s.id, { title: v });
    if (!v) setTitle(s.title); // never allow an empty title
  };

  const close = () => {
    commitTitle();
    onClose();
  };

  if (!snapshot) return null;
  const s = task ?? snapshot;
  const tomorrow = addDays(today, 1);
  const customDue = s.dueDate && s.dueDate !== today && s.dueDate !== tomorrow;

  const setDue = (d: DateKey | null) => onChange(s.id, { dueDate: d });

  return (
    <Sheet visible={!!task} onClose={close} accessibilityLabel="Edit task">
      <ScrollView keyboardShouldPersistTaps="handled" bounces={false} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <Text style={[styles.kicker, { color: t.sub }]}>Edit task</Text>
          <Pressable onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel="Done">
            <Text style={[styles.done, { color: t.accent }]}>Done</Text>
          </Pressable>
        </View>
        <TextInput
          value={title}
          onChangeText={setTitle}
          onBlur={commitTitle}
          onSubmitEditing={close}
          returnKeyType="done"
          submitBehavior="submit"
          multiline
          maxLength={200}
          style={[styles.input, noOutline, { color: t.text }]}
          accessibilityLabel="Task title"
        />

        <View style={[styles.field, { borderTopColor: t.line }]}>
          <Ionicons name="calendar-outline" size={18} color={t.sub} />
          <Text style={[styles.fieldLabel, { color: t.text }]}>Due</Text>
        </View>
        <View style={styles.chips}>
          <Chip label="None" selected={!s.dueDate} onPress={() => { setShowCal(false); setDue(null); }} />
          <Chip label="Today" selected={s.dueDate === today} onPress={() => { setShowCal(false); setDue(today); }} />
          <Chip label="Tomorrow" selected={s.dueDate === tomorrow} onPress={() => { setShowCal(false); setDue(tomorrow); }} />
          <Chip
            label={customDue ? relativeLabel(s.dueDate!, today) : 'Pick date…'}
            icon="calendar-number-outline"
            selected={!!customDue || showCal}
            onPress={() => setShowCal((v) => !v)}
          />
        </View>
        {showCal && (
          <View style={{ marginTop: 8 }}>
            <CalendarPicker
              value={s.dueDate}
              onChange={(d) => {
                setDue(d);
                setShowCal(false);
              }}
            />
          </View>
        )}

        <View style={[styles.field, { borderTopColor: t.line }]}>
          <Ionicons name="flag-outline" size={18} color={t.sub} />
          <Text style={[styles.fieldLabel, { color: t.text }]}>Priority</Text>
        </View>
        <View style={styles.chips}>
          {([0, 1, 2, 3] as Priority[]).map((p) => (
            <Chip
              key={p}
              label={PRIORITY_LABEL[p]}
              selected={s.priority === p}
              color={p ? priorityColor(t, p) : t.accent}
              softColor={p ? t.card2 : t.accentSoft}
              icon={p ? 'flag' : undefined}
              onPress={() => onChange(s.id, { priority: p })}
            />
          ))}
        </View>

        <SecondaryButton
          label="Delete task"
          icon="trash-outline"
          tone="danger"
          style={{ marginTop: 24, backgroundColor: 'transparent' }}
          onPress={() => {
            onDelete(s);
            onClose();
          }}
        />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  kicker: { fontSize: 12.5, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  done: { fontSize: 16, fontWeight: '600' },
  input: { fontSize: 20, fontWeight: '600', paddingVertical: 8, paddingHorizontal: 0, marginBottom: 6 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, marginTop: 10, marginBottom: 10 },
  fieldLabel: { fontSize: 15, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

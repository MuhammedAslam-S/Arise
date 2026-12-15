import { noOutline } from '../components/webStyles';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, Pressable } from 'react-native';
import { Sheet } from '../components/Sheet';
import { Chip, SecondaryButton } from '../components/ui';
import type { RoutineTask } from '../store/types';
import { useTheme } from '../theme';
import { normaliseTime } from '../utils/date';

const TIME_PRESETS = ['07:00', '09:00', '13:00', '18:00', '21:00'];

interface Props {
  task: RoutineTask | null;
  dayLabel: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canCopy: boolean;
  onClose: () => void;
  onChange: (patch: Partial<RoutineTask>) => void;
  onMove: (dir: -1 | 1) => void;
  onCopy: () => void;
  onDelete: () => void;
}

/** Edit one task of a routine day. Changes apply to this day only. */
export function RoutineTaskSheet({
  task,
  dayLabel,
  canMoveUp,
  canMoveDown,
  canCopy,
  onClose,
  onChange,
  onMove,
  onCopy,
  onDelete,
}: Props) {
  const t = useTheme();
  const [snap, setSnap] = useState(task);
  const [title, setTitle] = useState(task?.title ?? '');
  const [timeText, setTimeText] = useState(task?.time ?? '');

  // Keep the last task for the closing animation; reset the form for a different task.
  if (task && task !== snap) {
    if (task.id !== snap?.id) {
      setTitle(task.title);
      setTimeText(task.time ?? '');
    }
    setSnap(task);
  }

  if (!snap) return null;
  const s = task ?? snap;
  const timeValid = timeText.trim() === '' || normaliseTime(timeText) !== null;

  const commit = () => {
    const v = title.trim();
    if (v && v !== s.title) onChange({ title: v });
    if (!v) setTitle(s.title);
  };
  const close = () => {
    commit();
    if (timeValid) {
      const nt = timeText.trim() ? normaliseTime(timeText) : null;
      if (nt !== s.time) onChange({ time: nt });
    }
    onClose();
  };

  return (
    <Sheet visible={!!task} onClose={close} accessibilityLabel="Edit routine task">
      <View style={styles.head}>
        <Text style={[styles.kicker, { color: t.sub }]}>{dayLabel}</Text>
        <Pressable onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel="Done">
          <Text style={{ color: t.accent, fontSize: 16, fontWeight: '600' }}>Done</Text>
        </Pressable>
      </View>
      <TextInput
        value={title}
        onChangeText={setTitle}
        onBlur={commit}
        onSubmitEditing={close}
        returnKeyType="done"
        maxLength={200}
        style={[styles.input, noOutline, { color: t.text }]}
        accessibilityLabel="Task title"
      />
      <Text style={[styles.label, { color: t.sub }]}>Time (optional)</Text>
      <View style={styles.chips}>
        <Chip label="None" selected={!timeText.trim()} onPress={() => setTimeText('')} />
        {TIME_PRESETS.map((p) => (
          <Chip key={p} label={p} selected={normaliseTime(timeText) === p} onPress={() => setTimeText(p)} />
        ))}
        <TextInput
          value={timeText}
          onChangeText={setTimeText}
          placeholder="HH:MM"
          placeholderTextColor={t.faint}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          style={[
            styles.timeInput,
            { color: t.text, backgroundColor: t.card2, borderColor: timeValid ? 'transparent' : t.danger },
          ]}
          accessibilityLabel="Custom time, 24 hour format"
        />
      </View>
      {!timeValid && <Text style={{ color: t.danger, fontSize: 12.5, marginTop: 6 }}>Use 24-hour time, e.g. 07:30</Text>}

      <View style={styles.actions}>
        <View style={styles.half}><SecondaryButton label="Move up" icon="arrow-up" onPress={() => onMove(-1)} disabled={!canMoveUp} /></View>
        <View style={styles.half}><SecondaryButton label="Move down" icon="arrow-down" onPress={() => onMove(1)} disabled={!canMoveDown} /></View>
      </View>
      {canCopy && (
        <SecondaryButton
          label="Copy to other days…"
          icon="copy-outline"
          tone="accent"
          onPress={() => {
            close();
            setTimeout(onCopy, 250);
          }}
          style={{ marginTop: 8 }}
        />
      )}
      <SecondaryButton
        label="Delete from this day"
        icon="trash-outline"
        tone="danger"
        onPress={() => {
          onClose();
          onDelete();
        }}
        style={{ marginTop: 8, backgroundColor: 'transparent' }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  kicker: { fontSize: 12.5, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  input: { fontSize: 20, fontWeight: '600', paddingVertical: 8 },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 10, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  timeInput: { width: 78, height: 36, borderRadius: 11, paddingHorizontal: 10, fontSize: 14, fontWeight: '600', borderWidth: 1.5, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 18 },
  half: { flex: 1 },
});

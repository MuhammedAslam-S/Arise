import { Ionicons } from '@expo/vector-icons';
import { noOutline } from '../components/webStyles';
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable as GHPressable } from 'react-native-gesture-handler';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeInDown, FadeOut, LinearTransition, SharedValue, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { NavBar } from '../components/NavBar';
import { useToast } from '../components/Toast';
import { IconButton, PrimaryButton, SecondaryButton, haptic } from '../components/ui';
import { ActionMenu, ActionSheet } from '../sheets/ActionSheet';
import { CopyDaySheet, CopyRequest, CopyResult } from '../sheets/CopyDaySheet';
import { RoutineTaskSheet } from '../sheets/RoutineTaskSheet';
import { makeId, newRoutineTask, useStore } from '../store/store';
import type { Routine, RoutineTask } from '../store/types';
import { useTheme } from '../theme';
import { WEEKDAY_LETTER, WEEKDAY_LONG, weekdayIndex } from '../utils/date';

export function RoutineEditorScreen({
  routine,
  onBack,
  onEditDetails,
  onDelete,
}: {
  routine: Routine;
  onBack: () => void;
  onEditDetails: () => void;
  onDelete: () => void;
}) {
  const t = useTheme();
  const { dispatch, today } = useStore();
  const toast = useToast();
  const weekly = routine.mode === 'weekly';
  const todayIdx = weekdayIndex(today);
  const [day, setDay] = useState(
    routine.activeDays.includes(todayIdx) ? todayIdx : routine.activeDays[0] ?? 0,
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [copyReq, setCopyReq] = useState<CopyRequest | null>(null);
  const [menu, setMenu] = useState<ActionMenu | null>(null);
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const lastAdd = useRef<{ title: string; at: number } | null>(null);

  const list: RoutineTask[] = weekly ? routine.weekly[day] ?? [] : routine.daily;
  const dayOff = weekly && !routine.activeDays.includes(day);
  const dayName = weekly ? WEEKDAY_LONG[day] : 'Every day';

  const save = (r: Routine) => dispatch({ type: 'upsertRoutine', routine: r });
  const setList = (next: RoutineTask[], base: Routine = routine) => {
    if (weekly) {
      const w = base.weekly.map((l, i) => (i === day ? next : l));
      save({ ...base, weekly: w });
    } else save({ ...base, daily: next });
  };

  const addTask = () => {
    const title = draft.trim();
    if (!title) return;
    // Prevent accidental duplicate submits (double Enter / tap).
    const now = Date.now();
    if (lastAdd.current && lastAdd.current.title === title && now - lastAdd.current.at < 1200) return;
    lastAdd.current = { title, at: now };
    setList([...list, newRoutineTask(title)]);
    setDraft('');
    haptic.light();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const deleteTask = (task: RoutineTask) => {
    const before = routine;
    setList(list.filter((x) => x.id !== task.id));
    toast({ message: `“${task.title}” removed`, icon: 'trash-outline', actionLabel: 'Undo', onAction: () => save(before) });
  };

  const applyCopy = (src: number, r: CopyResult) => {
    const before = routine;
    const source = (routine.weekly[src] ?? []).filter((x) => r.taskIds.includes(x.id));
    const w = routine.weekly.map((l, i) => {
      if (!r.targets.includes(i)) return l;
      const copies = source.map((x) => ({ ...x, id: makeId('rt') }));
      return r.replace ? copies : [...l, ...copies];
    });
    const activeDays = Array.from(new Set([...routine.activeDays, ...r.targets])).sort();
    save({ ...routine, weekly: w, activeDays });
    haptic.success();
    const where = r.targets.length === 1 ? WEEKDAY_LONG[r.targets[0]] : `${r.targets.length} days`;
    toast({
      message: `Copied ${source.length} task${source.length === 1 ? '' : 's'} to ${where}`,
      icon: 'copy-outline',
      actionLabel: 'Undo',
      onAction: () => save(before),
    });
    if (r.targets.length === 1) setDay(r.targets[0]);
  };

  const setDayActive = (on: boolean) => {
    const activeDays = on ? [...routine.activeDays, day].sort() : routine.activeDays.filter((d) => d !== day);
    if (activeDays.length === 0) {
      toast({ message: 'A routine needs at least one active day', icon: 'information-circle-outline' });
      return;
    }
    save({ ...routine, activeDays });
  };

  const openMenu = () => {
    const actions: ActionMenu['actions'] = [];
    if (weekly) {
      if (list.length)
        actions.push({
          label: `Clear ${WEEKDAY_LONG[day]}`,
          icon: 'remove-circle-outline',
          onPress: () => {
            const before = routine;
            setList([]);
            toast({ message: `${WEEKDAY_LONG[day]} cleared`, actionLabel: 'Undo', onAction: () => save(before) });
          },
        });
      actions.push(
        dayOff
          ? { label: `Turn on ${WEEKDAY_LONG[day]}`, icon: 'sunny-outline', onPress: () => setDayActive(true) }
          : { label: `Make ${WEEKDAY_LONG[day]} a rest day`, icon: 'bed-outline', onPress: () => setDayActive(false) },
      );
    }
    actions.push({ label: 'Edit routine details', icon: 'create-outline', onPress: onEditDetails });
    actions.push({ label: 'Delete routine', icon: 'trash-outline', destructive: true, onPress: onDelete });
    setMenu({ title: `${routine.emoji} ${routine.name}`, actions });
  };

  const editingTask = list.find((x) => x.id === editing) ?? null;
  const editingIdx = editingTask ? list.indexOf(editingTask) : -1;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <NavBar
        title={routine.name}
        left={{ label: 'Back', back: true, onPress: onBack }}
        right={{ label: 'Done', bold: true, onPress: onBack }}
      />
      {weekly && (
        <View style={styles.days}>
          {WEEKDAY_LETTER.map((l, i) => {
            const on = i === day;
            const off = !routine.activeDays.includes(i);
            const count = routine.weekly[i]?.length ?? 0;
            return (
              <Pressable
                key={i}
                onPress={() => {
                  haptic.select();
                  setDay(i);
                  setDraft('');
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${WEEKDAY_LONG[i]}, ${off ? 'rest day' : `${count} tasks`}`}
                style={[
                  styles.day,
                  { backgroundColor: on ? t.accent : t.card, ...(on ? {} : (t.shadow as object)) },
                  !on && (off || count === 0) && { opacity: off ? 0.4 : 0.6 },
                ]}
              >
                <Text style={[styles.dayL, { color: on ? '#fff' : t.text }]}>{l}</Text>
                <Text style={[styles.dayS, { color: on ? 'rgba(255,255,255,0.85)' : t.sub }]}>
                  {off ? 'off' : on ? `${count} task${count === 1 ? '' : 's'}` : count || '—'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.titleRow}>
        <Text style={[styles.dayTitle, { color: t.text }]}>{dayName}</Text>
        <Text style={[styles.repeat, { color: t.sub }]}>{weekly ? 'Repeats weekly' : `${routine.durationDays}-day routine`}</Text>
        <IconButton icon="ellipsis-horizontal" label="More options" onPress={openMenu} color={t.text} />
      </View>

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {dayOff ? (
          <View style={[styles.offCard, { backgroundColor: t.card }]}>
            <Text style={{ fontSize: 28 }}>😴</Text>
            <Text style={[styles.offTitle, { color: t.text }]}>{WEEKDAY_LONG[day]} is a rest day</Text>
            <Text style={{ color: t.sub, textAlign: 'center', fontSize: 14 }}>Nothing is scheduled. Turn it on to plan tasks for it.</Text>
            <PrimaryButton label={`Turn on ${WEEKDAY_LONG[day]}`} onPress={() => setDayActive(true)} style={{ marginTop: 12, paddingHorizontal: 24 }} />
          </View>
        ) : (
          <>
            {list.map((task) => (
              <Animated.View key={task.id} entering={FadeInDown.duration(220)} exiting={FadeOut.duration(160)} layout={LinearTransition.duration(220)}>
                <EditorRow task={task} onPress={() => setEditing(task.id)} onDelete={() => deleteTask(task)} />
              </Animated.View>
            ))}
            {list.length === 0 && (
              <Text style={[styles.emptyHint, { color: t.sub }]}>
                No tasks yet{weekly ? ` for ${WEEKDAY_LONG[day]}` : ''}. Type one below
                {weekly ? ', or copy another day into it' : ''}.
              </Text>
            )}
            <View
              style={[
                styles.addRow,
                focused
                  ? { backgroundColor: t.card, borderColor: t.accent, borderStyle: 'solid' }
                  : { borderColor: t.line, borderStyle: 'dashed' },
              ]}
            >
              <Ionicons name="add" size={20} color={t.accent} />
              <TextInput
                ref={inputRef}
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={addTask}
                submitBehavior="submit"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={`Add task to ${weekly ? WEEKDAY_LONG[day] : 'routine'}`}
                placeholderTextColor={focused ? t.faint : t.accent}
                returnKeyType="done"
                maxLength={200}
                style={[styles.addInput, noOutline, { color: t.text }, !focused && !draft && { fontWeight: '600' }]}
                accessibilityLabel={`New task for ${dayName}`}
              />
              {(focused || !!draft) && (
                <Pressable onPress={addTask} disabled={!draft.trim()} accessibilityRole="button" accessibilityLabel="Add" hitSlop={8}>
                  <Text style={{ color: t.accent, fontWeight: '700', opacity: draft.trim() ? 1 : 0.4 }}>Add</Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </ScrollView>

      {weekly && !dayOff && list.length > 0 && (
        <View style={styles.footer}>
          <SecondaryButton
            label={`Copy ${WEEKDAY_LONG[day]} to…`}
            icon="copy-outline"
            tone="accent"
            onPress={() => setCopyReq({ sourceDay: day })}
          />
        </View>
      )}

      <RoutineTaskSheet
        task={editingTask}
        dayLabel={weekly ? WEEKDAY_LONG[day] : routine.name}
        canMoveUp={editingIdx > 0}
        canMoveDown={editingIdx >= 0 && editingIdx < list.length - 1}
        canCopy={weekly}
        onClose={() => setEditing(null)}
        onChange={(patch) => editingTask && setList(list.map((x) => (x.id === editingTask.id ? { ...x, ...patch } : x)))}
        onMove={(dir) => {
          if (editingIdx < 0) return;
          const j = editingIdx + dir;
          if (j < 0 || j >= list.length) return;
          const next = [...list];
          [next[editingIdx], next[j]] = [next[j], next[editingIdx]];
          setList(next);
        }}
        onCopy={() => editingTask && setCopyReq({ sourceDay: day, taskIds: [editingTask.id] })}
        onDelete={() => editingTask && deleteTask(editingTask)}
      />
      {weekly && <CopyDaySheet routine={routine} request={copyReq} onClose={() => setCopyReq(null)} onCopy={applyCopy} />}
      <ActionSheet menu={menu} onClose={() => setMenu(null)} />
    </KeyboardAvoidingView>
  );
}

function EditorRow({ task, onPress, onDelete }: { task: RoutineTask; onPress: () => void; onDelete: () => void }) {
  const t = useTheme();
  return (
    <ReanimatedSwipeable
      friction={1.6}
      rightThreshold={40}
      overshootRight={false}
      containerStyle={{ borderRadius: 16, marginBottom: 8 }}
      renderRightActions={(progress) => (
        <EditorDelete progress={progress} label={`Delete ${task.title}`} onPress={onDelete} />
      )}
    >
      <GHPressable
        onPress={onPress}
        onLongPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${task.title}${task.time ? ` at ${task.time}` : ''}`}
        accessibilityHint="Tap to edit, reorder or copy. Swipe left to delete."
        style={({ pressed }) => [styles.row, { backgroundColor: t.card, ...(t.shadow as object) }, pressed && { opacity: 0.85 }]}
      >
        <Text style={[styles.rowTitle, { color: t.text }]} numberOfLines={2}>
          {task.title}
        </Text>
        {task.time && <Text style={[styles.time, { color: t.sub }]}>{task.time}</Text>}
        <Ionicons name="chevron-forward" size={16} color={t.faint} />
      </GHPressable>
    </ReanimatedSwipeable>
  );
}

function EditorDelete({ progress, label, onPress }: { progress: SharedValue<number>; label: string; onPress: () => void }) {
  const t = useTheme();
  const style = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0, 0.15, 1], [0, 0.8, 1]) }));
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.del}>
      <Animated.View style={[styles.delInner, { backgroundColor: t.danger }, style]}>
        <Ionicons name="trash-outline" size={20} color="#fff" />
        <Text style={styles.delText}>Delete</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 8 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12, minHeight: 52, justifyContent: 'center' },
  dayL: { fontSize: 15, fontWeight: '700' },
  dayS: { fontSize: 10.5, fontWeight: '600', marginTop: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 24, paddingRight: 12, paddingTop: 14, paddingBottom: 4, gap: 8 },
  dayTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  repeat: { flex: 1, textAlign: 'right', fontSize: 13, fontWeight: '600' },
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, minHeight: 54, borderRadius: 16, paddingVertical: 12 },
  rowTitle: { flex: 1, fontSize: 16, fontWeight: '500' },
  time: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  del: { width: 88, paddingLeft: 8 },
  delInner: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 2 },
  delText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyHint: { fontSize: 14, textAlign: 'center', paddingVertical: 18, paddingHorizontal: 20, lineHeight: 20 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, borderWidth: 1.5, paddingHorizontal: 14, minHeight: 54 },
  addInput: { flex: 1, fontSize: 16, paddingVertical: 12 },
  offCard: { borderRadius: 20, padding: 24, alignItems: 'center', gap: 6 },
  offTitle: { fontSize: 17, fontWeight: '700' },
  footer: { position: 'absolute', left: 16, right: 16, bottom: 12 },
});

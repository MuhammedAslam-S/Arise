import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { EmptyState } from '../components/EmptyState';
import { WeekRingsCard } from '../components/RoutineVisuals';
import { MetaItem, TaskRow } from '../components/TaskRow';
import { PRIORITY_LABEL, priorityColor } from '../components/ui';
import { routineStatus, tasksForDate } from '../store/routineLogic';
import { useStore } from '../store/store';
import type { Routine, RoutineTask, Task } from '../store/types';
import { Theme, routineColor, useTheme } from '../theme';
import { DateKey, relativeLabel, toKey } from '../utils/date';

export type ListMode = 'today' | 'all';

interface RoutineItem {
  routine: Routine;
  task: RoutineTask;
  done: boolean;
}

type Row =
  | { kind: 'routines'; key: string; routines: Routine[] }
  | { kind: 'task'; key: string; task: Task }
  | { kind: 'rtask'; key: string; item: RoutineItem }
  | { kind: 'completedHeader'; key: string; count: number }
  | { kind: 'empty'; key: string; variant: 'fresh' | 'done' };

export interface TaskHandlers {
  onToggleTask: (t: Task) => void;
  onEditTask: (t: Task) => void;
  onTaskMenu: (t: Task) => void;
  onDeleteTask: (t: Task) => void;
  onToggleRoutineTask: (r: Routine, rt: RoutineTask) => void;
  onRoutineTaskMenu: (r: Routine, rt: RoutineTask, done: boolean) => void;
  onOpenRoutine: (r: Routine) => void;
}

function completedOn(t: Task): DateKey | null {
  return t.completedAt ? toKey(new Date(t.completedAt)) : null;
}

/** Sort: overdue/dated first (by date), then priority, then newest. */
function sortPending(a: Task, b: Task) {
  if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
  if (a.dueDate && !b.dueDate) return -1;
  if (!a.dueDate && b.dueDate) return 1;
  if (a.priority !== b.priority) return b.priority - a.priority;
  return b.createdAt - a.createdAt;
}

export function useListData(mode: ListMode) {
  const { state, today } = useStore();
  return useMemo(() => {
    const activeRoutines = state.routines.filter((r) => routineStatus(r, today) === 'active');
    let pending: Task[];
    let completed: Task[];
    const routineItems: RoutineItem[] = [];

    if (mode === 'today') {
      pending = state.tasks.filter((t) => !t.completedAt && t.dueDate && t.dueDate <= today);
      completed = state.tasks.filter((t) => completedOn(t) === today && t.dueDate && t.dueDate <= today);
      for (const r of activeRoutines) {
        const done = new Set(state.completions[r.id]?.[today] ?? []);
        for (const task of tasksForDate(r, today)) routineItems.push({ routine: r, task, done: done.has(task.id) });
      }
      routineItems.sort((a, b) => (a.task.time ?? '99') .localeCompare(b.task.time ?? '99'));
    } else {
      pending = state.tasks.filter((t) => !t.completedAt);
      completed = state.tasks.filter((t) => !!t.completedAt);
    }
    pending.sort(sortPending);
    completed.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

    const rDone = routineItems.filter((i) => i.done);
    const rPending = routineItems.filter((i) => !i.done);
    const done = completed.length + rDone.length;
    const total = done + pending.length + rPending.length;

    const todayRoutines = activeRoutines.filter((r) => tasksForDate(r, today).length > 0);
    return { pending, completed, rPending, rDone, done, total, todayRoutines };
  }, [state.tasks, state.routines, state.completions, today, mode]);
}

function taskMeta(t: Theme, task: Task, today: DateKey): MetaItem[] {
  const meta: MetaItem[] = [];
  if (task.dueDate) {
    const overdue = task.dueDate < today;
    meta.push({
      key: 'due',
      label: overdue ? `${relativeLabel(task.dueDate, today)} · overdue` : relativeLabel(task.dueDate, today),
      icon: 'time-outline',
      color: overdue ? t.danger : task.dueDate === today ? t.accent : undefined,
    });
  }
  if (task.priority) {
    meta.push({ key: 'p', label: PRIORITY_LABEL[task.priority], icon: 'flag', color: priorityColor(t, task.priority) });
  }
  return meta;
}

export function TasksScreen({ mode, handlers, header }: { mode: ListMode; handlers: TaskHandlers; header: React.ReactElement }) {
  const t = useTheme();
  const { state, today, dispatch } = useStore();
  const data = useListData(mode);
  const expanded = state.completedExpanded;

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    if (mode === 'today' && data.todayRoutines.length) {
      out.push({ kind: 'routines', key: 'routines', routines: data.todayRoutines });
    }
    for (const item of data.rPending) out.push({ kind: 'rtask', key: `r:${item.routine.id}:${item.task.id}`, item });
    for (const task of data.pending) out.push({ kind: 'task', key: task.id, task });
    const pendingCount = data.pending.length + data.rPending.length;
    if (pendingCount === 0) out.push({ kind: 'empty', key: 'empty', variant: data.done > 0 ? 'done' : 'fresh' });
    const doneCount = data.completed.length + data.rDone.length;
    if (doneCount) {
      out.push({ kind: 'completedHeader', key: 'completedHeader', count: doneCount });
      if (expanded) {
        for (const item of data.rDone) out.push({ kind: 'rtask', key: `r:${item.routine.id}:${item.task.id}`, item });
        for (const task of data.completed) out.push({ kind: 'task', key: task.id, task });
      }
    }
    return out;
  }, [data, expanded, mode]);

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      switch (item.kind) {
        case 'routines':
          return <RoutineCards routines={item.routines} onOpen={handlers.onOpenRoutine} />;
        case 'task': {
          const task = item.task;
          return (
            <Animated.View entering={FadeInDown.duration(260)} exiting={FadeOut.duration(180)} style={styles.rowWrap}>
              <TaskRow
                title={task.title}
                checked={!!task.completedAt}
                ringColor={task.priority >= 2 ? priorityColor(t, task.priority) : t.checkbox}
                meta={taskMeta(t, task, today)}
                onToggle={() => handlers.onToggleTask(task)}
                onPress={() => handlers.onEditTask(task)}
                onLongPress={() => handlers.onTaskMenu(task)}
                onDelete={() => handlers.onDeleteTask(task)}
                accessibilityHint="Tap to edit. Long press for more actions. Swipe left to delete."
              />
            </Animated.View>
          );
        }
        case 'rtask': {
          const { routine, task, done } = item.item;
          const c = routineColor(t, routine.color);
          const meta: MetaItem[] = [
            {
              key: 'r',
              label: routine.name,
              icon: 'repeat',
              pill: { fg: c, bg: t.dark ? `${c}33` : `${c}1F` },
            },
          ];
          if (task.time) meta.push({ key: 'time', label: task.time, icon: 'time-outline' });
          return (
            <Animated.View entering={FadeInDown.duration(260)} exiting={FadeOut.duration(180)} style={styles.rowWrap}>
              <TaskRow
                title={task.title}
                checked={done}
                ringColor={t.checkbox}
                meta={meta}
                onToggle={() => handlers.onToggleRoutineTask(routine, task)}
                onPress={() => handlers.onRoutineTaskMenu(routine, task, done)}
                onLongPress={() => handlers.onRoutineTaskMenu(routine, task, done)}
                accessibilityHint={`Part of the ${routine.name} routine. Tap for options.`}
              />
            </Animated.View>
          );
        }
        case 'completedHeader':
          return (
            <Pressable
              onPress={() => dispatch({ type: 'setCompletedExpanded', value: !expanded })}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={`Completed, ${item.count} tasks. ${expanded ? 'Collapse' : 'Expand'}`}
              style={styles.completedHeader}
              hitSlop={6}
            >
              <Text style={[styles.completedText, { color: t.sub }]}>Completed · {item.count}</Text>
              <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={14} color={t.sub} />
            </Pressable>
          );
        case 'empty':
          if (item.variant === 'done') {
            return (
              <EmptyState
                kind="done"
                title={mode === 'today' ? 'All done for today 🎉' : 'All done 🎉'}
                message={`You've completed ${data.done === 1 ? 'your task' : `all ${data.done} tasks`}.\nEnjoy the rest of your day.`}
              />
            );
          }
          return mode === 'today' ? (
            <EmptyState
              kind="fresh"
              title="A fresh start"
              message={'Nothing planned for today.\nTap + to add a task — just a title is all it takes.'}
            />
          ) : (
            <EmptyState kind="fresh" title="A fresh start" message={'No tasks yet. Tap + to add your first one —\njust a title is all it takes.'} />
          );
      }
    },
    [t, today, handlers, expanded, dispatch, mode, data.done],
  );

  return (
    <Animated.FlatList
      data={rows}
      keyExtractor={(r) => r.key}
      renderItem={renderItem}
      ListHeaderComponent={header}
      itemLayoutAnimation={LinearTransition.duration(240)}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      initialNumToRender={14}
      windowSize={11}
    />
  );
}

function RoutineCards({ routines, onOpen }: { routines: Routine[]; onOpen: (r: Routine) => void }) {
  const { state, today } = useStore();
  const { width } = useWindowDimensions();
  if (routines.length === 1) {
    return (
      <Animated.View entering={FadeIn} style={styles.rowWrap}>
        <WeekRingsCard routine={routines[0]} completions={state.completions} today={today} onPress={() => onOpen(routines[0])} />
      </Animated.View>
    );
  }
  const cardW = Math.min(width, 520) - 32 - 28;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={cardW + 10}
      decelerationRate="fast"
      contentContainerStyle={{ paddingHorizontal: 16, gap: 10, paddingBottom: 8 }}
      style={{ marginHorizontal: -16 }}
    >
      {routines.map((r) => (
        <View key={r.id} style={{ width: cardW }}>
          <WeekRingsCard routine={r} completions={state.completions} today={today} onPress={() => onOpen(r)} />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 140 },
  rowWrap: { marginBottom: 8 },
  completedHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingTop: 14, paddingBottom: 8, minHeight: 44 },
  completedText: { fontSize: 13.5, fontWeight: '600' },
});

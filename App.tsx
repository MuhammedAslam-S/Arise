import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, SlideInLeft, SlideInRight, ZoomIn } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from './src/components/Header';
import { ToastProvider, useToast } from './src/components/Toast';
import { PressableScale, Segmented, haptic } from './src/components/ui';
import { RoutineDetailScreen } from './src/screens/RoutineDetailScreen';
import { RoutineEditorScreen } from './src/screens/RoutineEditorScreen';
import { RoutineFormScreen } from './src/screens/RoutineFormScreen';
import { RoutinesScreen, daysSummary } from './src/screens/RoutinesScreen';
import { ListMode, TaskHandlers, TasksScreen, useListData } from './src/screens/TasksScreen';
import { ActionMenu, ActionSheet } from './src/sheets/ActionSheet';
import { EditTaskSheet } from './src/sheets/EditTaskSheet';
import { QuickAddSheet } from './src/sheets/QuickAddSheet';
import { StoreProvider, makeId, useStore } from './src/store/store';
import type { Routine, Task } from './src/store/types';
import { ThemeContext, darkTheme, lightTheme, useTheme } from './src/theme';
import { addDays, headerDate } from './src/utils/date';

type Tab = ListMode | 'routines';
type Route =
  | { name: 'routine'; id: string }
  | { name: 'editor'; id: string }
  | { name: 'form'; id: string | null };

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StoreProvider>
          <Themed />
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Themed() {
  const { state } = useStore();
  const scheme = useColorScheme();
  const dark = state.themeMode === 'system' ? scheme === 'dark' : state.themeMode === 'dark';
  const theme = dark ? darkTheme : lightTheme;
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.body.style.backgroundColor = theme.bg;
  }, [theme.bg]);
  return (
    <ThemeContext.Provider value={theme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ToastProvider>
        <Main />
      </ToastProvider>
    </ThemeContext.Provider>
  );
}

function Main() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { state, dispatch, today } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('today');
  const [stack, setStack] = useState<Route[]>([]);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menu, setMenu] = useState<ActionMenu | null>(null);
  const [navDir, setNavDir] = useState<'push' | 'pop'>('push');

  const push = useCallback((r: Route) => {
    setNavDir('push');
    setStack((s) => [...s, r]);
  }, []);
  const pop = useCallback(() => {
    setNavDir('pop');
    setStack((s) => s.slice(0, -1));
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) {
        pop();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, pop]);

  /* ---------------- one-off tasks ---------------- */
  const addTask = useCallback(
    (title: string, due: string | null, priority: Task['priority']) => {
      const task: Task = { id: makeId('task'), title, createdAt: Date.now(), completedAt: null, dueDate: due, priority };
      dispatch({ type: 'addTask', task });
      haptic.success();
      if (tab === 'today' && due !== today) {
        toast({ message: due ? 'Task added · scheduled later' : 'Task added to All Tasks', icon: 'checkmark-circle' });
      } else {
        toast({ message: 'Task added', icon: 'checkmark-circle' });
      }
    },
    [dispatch, toast, tab, today],
  );

  const deleteTask = useCallback(
    (task: Task) => {
      const index = state.tasks.findIndex((x) => x.id === task.id);
      if (index < 0) return;
      const snapshot = state.tasks[index];
      dispatch({ type: 'deleteTask', id: task.id });
      toast({
        message: `“${task.title}” deleted`,
        icon: 'trash-outline',
        actionLabel: 'Undo',
        onAction: () => dispatch({ type: 'restoreTask', task: snapshot, index }),
      });
    },
    [state.tasks, dispatch, toast],
  );

  const deleteRoutine = useCallback(
    (r: Routine) => {
      const index = state.routines.findIndex((x) => x.id === r.id);
      const completions = state.completions[r.id] ?? {};
      setNavDir('pop');
      setStack([]);
      setTab('routines');
      dispatch({ type: 'deleteRoutine', id: r.id });
      toast({
        message: `“${r.name}” deleted`,
        icon: 'trash-outline',
        actionLabel: 'Undo',
        onAction: () => dispatch({ type: 'restoreRoutine', routine: r, index, completions }),
      });
    },
    [state.routines, state.completions, dispatch, toast],
  );

  const routineMenu = useCallback(
    (r: Routine) =>
      setMenu({
        title: `${r.emoji} ${r.name}`,
        subtitle: `${r.durationDays}-day routine · ${daysSummary(r)}`,
        actions: [
          { label: 'View progress', icon: 'stats-chart-outline', onPress: () => push({ name: 'routine', id: r.id }) },
          { label: 'Edit tasks', icon: 'list-outline', onPress: () => push({ name: 'editor', id: r.id }) },
          { label: 'Edit details', icon: 'create-outline', onPress: () => push({ name: 'form', id: r.id }) },
          { label: 'Delete routine', icon: 'trash-outline', destructive: true, onPress: () => deleteRoutine(r) },
        ],
      }),
    [push, deleteRoutine],
  );

  const handlers: TaskHandlers = useMemo(
    () => ({
      onToggleTask: (task) => dispatch({ type: 'toggleTask', id: task.id }),
      onEditTask: (task) => setEditingId(task.id),
      onDeleteTask: deleteTask,
      onTaskMenu: (task) => {
        const done = !!task.completedAt;
        const actions: ActionMenu['actions'] = [
          { label: 'Edit', icon: 'create-outline', onPress: () => setEditingId(task.id) },
          {
            label: done ? 'Mark as not done' : 'Mark complete',
            icon: done ? 'arrow-undo-outline' : 'checkmark-circle-outline',
            onPress: () => dispatch({ type: 'toggleTask', id: task.id }),
          },
        ];
        if (!done) {
          if (task.dueDate !== today)
            actions.push({ label: 'Do it today', icon: 'today-outline', onPress: () => dispatch({ type: 'updateTask', id: task.id, patch: { dueDate: today } }) });
          actions.push({
            label: 'Move to tomorrow',
            icon: 'arrow-forward-circle-outline',
            onPress: () => {
              dispatch({ type: 'updateTask', id: task.id, patch: { dueDate: addDays(today, 1) } });
              toast({ message: 'Moved to tomorrow', icon: 'arrow-forward-circle-outline' });
            },
          });
        }
        actions.push({ label: 'Delete', icon: 'trash-outline', destructive: true, onPress: () => deleteTask(task) });
        setMenu({ title: task.title, actions });
      },
      onToggleRoutineTask: (r, rt) => dispatch({ type: 'toggleRoutineTask', routineId: r.id, taskId: rt.id, date: today }),
      onRoutineTaskMenu: (r, rt, done) =>
        setMenu({
          title: rt.title,
          subtitle: `${r.emoji} ${r.name}${rt.time ? ` · ${rt.time}` : ''}`,
          actions: [
            {
              label: done ? 'Mark as not done' : 'Mark complete',
              icon: done ? 'arrow-undo-outline' : 'checkmark-circle-outline',
              onPress: () => dispatch({ type: 'toggleRoutineTask', routineId: r.id, taskId: rt.id, date: today }),
            },
            { label: 'View routine progress', icon: 'stats-chart-outline', onPress: () => push({ name: 'routine', id: r.id }) },
            { label: 'Edit routine tasks', icon: 'create-outline', onPress: () => push({ name: 'editor', id: r.id }) },
          ],
        }),
      onOpenRoutine: (r) => push({ name: 'routine', id: r.id }),
    }),
    [dispatch, deleteTask, today, toast, push],
  );

  /* ---------------- screens ---------------- */
  const routineOf = (id: string | null) => state.routines.find((r) => r.id === id) ?? null;
  // A route whose routine no longer exists (e.g. deleted) falls back to the tabs.
  const top = stack[stack.length - 1];
  const route = top && (top.name === 'form' || routineOf(top.id)) ? top : undefined;

  let screen: React.ReactNode = null;
  let screenKey = `tab:${tab}`;
  if (route) {
    screenKey = `${route.name}:${route.id}:${stack.length}`;
    const r = routineOf(route.id);
    if (route.name === 'routine' && r) {
      screen = <RoutineDetailScreen routine={r} onBack={pop} onEdit={() => push({ name: 'editor', id: r.id })} />;
    } else if (route.name === 'editor' && r) {
      screen = (
        <RoutineEditorScreen
          routine={r}
          onBack={pop}
          onEditDetails={() => push({ name: 'form', id: r.id })}
          onDelete={() => deleteRoutine(r)}
        />
      );
    } else if (route.name === 'form') {
      screen = (
        <RoutineFormScreen
          routine={r}
          onCancel={pop}
          onSaved={(saved, created) => {
            if (created) {
              setNavDir('push');
              setTab('routines');
              setStack([{ name: 'routine', id: saved.id }, { name: 'editor', id: saved.id }]);
            } else pop();
          }}
        />
      );
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: t.bg, paddingTop: insets.top, paddingBottom: route ? insets.bottom : 0 }]}>
      <Animated.View
        key={screenKey}
        style={{ flex: 1 }}
        entering={
          route
            ? navDir === 'push'
              ? SlideInRight.duration(260)
              : SlideInLeft.duration(240)
            : FadeIn.duration(180)
        }
      >
        {screen ?? (
          <TabContent tab={tab} setTab={setTab} handlers={handlers} onOpenRoutine={(r) => push({ name: 'routine', id: r.id })} onRoutineMenu={routineMenu} onCreateRoutine={() => push({ name: 'form', id: null })} />
        )}
      </Animated.View>

      {!route && (
        <Animated.View entering={ZoomIn.delay(100)} exiting={FadeOut} style={[styles.fabWrap, { bottom: insets.bottom + 24 }]}>
          <PressableScale
            onPress={() => {
              haptic.light();
              if (tab === 'routines') push({ name: 'form', id: null });
              else setAdding(true);
            }}
            scaleTo={0.9}
            accessibilityRole="button"
            accessibilityLabel={tab === 'routines' ? 'New routine' : 'Add task'}
            style={[styles.fab, { backgroundColor: t.accent, shadowColor: t.accent }]}
          >
            <Ionicons name="add" size={30} color="#fff" />
          </PressableScale>
        </Animated.View>
      )}

      <QuickAddSheet
        visible={adding}
        onClose={() => setAdding(false)}
        today={today}
        defaultDue={tab === 'today' ? today : null}
        onAdd={addTask}
      />
      <EditTaskSheet
        task={state.tasks.find((x) => x.id === editingId) ?? null}
        today={today}
        onClose={() => setEditingId(null)}
        onChange={(id, patch) => dispatch({ type: 'updateTask', id, patch })}
        onDelete={deleteTask}
      />
      <ActionSheet menu={menu} onClose={() => setMenu(null)} />
    </View>
  );
}

function TabContent({
  tab,
  setTab,
  handlers,
  onOpenRoutine,
  onRoutineMenu,
  onCreateRoutine,
}: {
  tab: Tab;
  setTab: (t: Tab) => void;
  handlers: TaskHandlers;
  onOpenRoutine: (r: Routine) => void;
  onRoutineMenu: (r: Routine) => void;
  onCreateRoutine: () => void;
}) {
  const { state, dispatch, today } = useStore();
  const listData = useListData(tab === 'all' ? 'all' : 'today');
  const activeCount = state.routines.filter((r) => r.startDate <= today && addDays(r.startDate, r.durationDays - 1) >= today).length;

  const header = (
    <View style={{ marginHorizontal: tab === 'routines' ? 0 : -16 }}>
      <Header
        kicker={tab === 'routines' ? `${activeCount} active routine${activeCount === 1 ? '' : 's'}` : headerDate(today)}
        title={tab === 'routines' ? 'Routines' : 'My Tasks'}
        progress={tab === 'routines' ? undefined : { done: listData.done, total: listData.total }}
        themeMode={state.themeMode}
        onThemeChange={(mode) => dispatch({ type: 'setThemeMode', mode })}
      />
      <Segmented
        value={tab}
        onChange={setTab}
        style={styles.tabs}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'all', label: 'All Tasks' },
          { value: 'routines', label: 'Routines', icon: 'repeat' },
        ]}
      />
    </View>
  );

  return (
    <Animated.View key={tab} entering={FadeIn.duration(200)} style={{ flex: 1 }}>
      {tab === 'routines' ? (
        <RoutinesScreen header={<View style={{ marginHorizontal: -16 }}>{header}</View>} onOpen={onOpenRoutine} onMenu={onRoutineMenu} onCreate={onCreateRoutine} />
      ) : (
        <TasksScreen mode={tab} handlers={handlers} header={header} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  tabs: { marginHorizontal: 24, marginTop: 18, marginBottom: 12 },
  fabWrap: { position: 'absolute', right: 24 },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.42,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
});

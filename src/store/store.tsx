import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState as RNAppState } from 'react-native';
import { DateKey, todayKey } from '../utils/date';
import type { ThemeMode } from '../theme';
import { AppState, initialState, Routine, RoutineTask, Task } from './types';

const STORAGE_KEY = '@arise/state/v1';

let idCounter = 0;
export function makeId(prefix = 'id'): string {
  idCounter = (idCounter + 1) % 1e6;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'addTask'; task: Task }
  | { type: 'updateTask'; id: string; patch: Partial<Omit<Task, 'id'>> }
  | { type: 'toggleTask'; id: string }
  | { type: 'deleteTask'; id: string }
  | { type: 'restoreTask'; task: Task; index: number }
  | { type: 'upsertRoutine'; routine: Routine }
  | { type: 'deleteRoutine'; id: string }
  | { type: 'restoreRoutine'; routine: Routine; index: number; completions: Record<DateKey, string[]> }
  | { type: 'toggleRoutineTask'; routineId: string; taskId: string; date: DateKey }
  | { type: 'setThemeMode'; mode: ThemeMode }
  | { type: 'setCompletedExpanded'; value: boolean };

function reducer(state: AppState, a: Action): AppState {
  switch (a.type) {
    case 'hydrate':
      return a.state;
    case 'addTask':
      return { ...state, tasks: [a.task, ...state.tasks] };
    case 'updateTask':
      return { ...state, tasks: state.tasks.map((t) => (t.id === a.id ? { ...t, ...a.patch } : t)) };
    case 'toggleTask':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === a.id ? { ...t, completedAt: t.completedAt ? null : Date.now() } : t,
        ),
      };
    case 'deleteTask':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== a.id) };
    case 'restoreTask': {
      if (state.tasks.some((t) => t.id === a.task.id)) return state;
      const tasks = [...state.tasks];
      tasks.splice(Math.min(a.index, tasks.length), 0, a.task);
      return { ...state, tasks };
    }
    case 'upsertRoutine': {
      const exists = state.routines.some((r) => r.id === a.routine.id);
      return {
        ...state,
        routines: exists
          ? state.routines.map((r) => (r.id === a.routine.id ? a.routine : r))
          : [...state.routines, a.routine],
      };
    }
    case 'deleteRoutine': {
      const { [a.id]: _removed, ...rest } = state.completions;
      return { ...state, routines: state.routines.filter((r) => r.id !== a.id), completions: rest };
    }
    case 'restoreRoutine': {
      if (state.routines.some((r) => r.id === a.routine.id)) return state;
      const routines = [...state.routines];
      routines.splice(Math.min(a.index, routines.length), 0, a.routine);
      return { ...state, routines, completions: { ...state.completions, [a.routine.id]: a.completions } };
    }
    case 'toggleRoutineTask': {
      const byDate = state.completions[a.routineId] ?? {};
      const ids = byDate[a.date] ?? [];
      const next = ids.includes(a.taskId) ? ids.filter((i) => i !== a.taskId) : [...ids, a.taskId];
      return {
        ...state,
        completions: { ...state.completions, [a.routineId]: { ...byDate, [a.date]: next } },
      };
    }
    case 'setThemeMode':
      return { ...state, themeMode: a.mode };
    case 'setCompletedExpanded':
      return { ...state, completedExpanded: a.value };
  }
}

/** Defensive load: ignore anything that isn't shaped like our state. */
function parseStored(raw: string | null): AppState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    if (!s || s.version !== 1 || !Array.isArray(s.tasks) || !Array.isArray(s.routines)) return null;
    return { ...initialState, ...s };
  } catch {
    return null;
  }
}

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  today: DateKey;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(todayKey());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(state);
  const readyRef = useRef(false);
  useEffect(() => {
    latest.current = state;
    readyRef.current = ready;
  }, [state, ready]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        const s = parseStored(raw);
        if (s) dispatch({ type: 'hydrate', state: s });
      })
      .finally(() => setReady(true));
  }, []);

  // Persist (debounced) after every change once loaded.
  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }, 150);
  }, [state, ready]);

  // Flush on background, and roll "today" over when the app comes back after midnight.
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s === 'active') setToday(todayKey());
      // Never write before stored data has loaded, or we'd overwrite it with an empty state.
      else if (readyRef.current) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latest.current)).catch(() => {});
    });
    const timer = setInterval(() => setToday(todayKey()), 60_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);

  const value = useMemo(() => ({ state, dispatch, today }), [state, today]);
  if (!ready) return null;
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}

export function newRoutineTask(title: string, time: string | null = null): RoutineTask {
  return { id: makeId('rt'), title: title.trim(), time };
}

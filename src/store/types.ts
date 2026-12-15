import type { DateKey } from '../utils/date';
import type { ThemeMode } from '../theme';

/** 0 none · 1 low · 2 medium · 3 high */
export type Priority = 0 | 1 | 2 | 3;

export interface Task {
  id: string;
  title: string;
  createdAt: number;
  completedAt: number | null;
  dueDate: DateKey | null;
  priority: Priority;
}

export interface RoutineTask {
  id: string;
  title: string;
  /** Optional "HH:MM" */
  time: string | null;
}

export type RoutineMode = 'daily' | 'weekly';

export interface Routine {
  id: string;
  name: string;
  emoji: string;
  color: string;
  mode: RoutineMode;
  startDate: DateKey;
  durationDays: number;
  /** Weekdays the routine runs on, 0 = Monday … 6 = Sunday */
  activeDays: number[];
  /** Task list used when mode === 'daily' */
  daily: RoutineTask[];
  /** Task lists per weekday used when mode === 'weekly' */
  weekly: RoutineTask[][];
  createdAt: number;
}

/** routineId -> date -> ids of routine tasks completed that day */
export type Completions = Record<string, Record<DateKey, string[]>>;

export interface AppState {
  version: 1;
  tasks: Task[];
  routines: Routine[];
  completions: Completions;
  themeMode: ThemeMode;
  completedExpanded: boolean;
}

export const initialState: AppState = {
  version: 1,
  tasks: [],
  routines: [],
  completions: {},
  themeMode: 'system',
  completedExpanded: true,
};

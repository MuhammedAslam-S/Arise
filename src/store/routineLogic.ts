import { addDays, DateKey, diffDays, weekdayIndex } from '../utils/date';
import type { Completions, Routine, RoutineTask } from './types';

export function routineEndDate(r: Routine): DateKey {
  return addDays(r.startDate, r.durationDays - 1);
}

export function isWithinRoutine(r: Routine, date: DateKey): boolean {
  const d = diffDays(r.startDate, date);
  return d >= 0 && d < r.durationDays;
}

/** Tasks the routine schedules on a given date (empty if none / off day / outside range). */
export function tasksForDate(r: Routine, date: DateKey): RoutineTask[] {
  if (!isWithinRoutine(r, date)) return [];
  const wd = weekdayIndex(date);
  if (!r.activeDays.includes(wd)) return [];
  return r.mode === 'daily' ? r.daily : r.weekly[wd] ?? [];
}

export function doneIdsFor(c: Completions, routineId: string, date: DateKey): string[] {
  return c[routineId]?.[date] ?? [];
}

export interface DayStat {
  date: DateKey;
  total: number;
  done: number;
}

export function dayStat(r: Routine, c: Completions, date: DateKey): DayStat {
  const tasks = tasksForDate(r, date);
  const ids = new Set(doneIdsFor(c, r.id, date));
  const done = tasks.filter((t) => ids.has(t.id)).length;
  return { date, total: tasks.length, done };
}

/** 0 nothing · 1 some (<50%) · 2 most · 3 all done */
export function dayLevel(s: DayStat): 0 | 1 | 2 | 3 {
  if (s.total === 0 || s.done === 0) return 0;
  if (s.done >= s.total) return 3;
  return s.done / s.total < 0.5 ? 1 : 2;
}

export type RoutineStatus = 'upcoming' | 'active' | 'finished';

export function routineStatus(r: Routine, today: DateKey): RoutineStatus {
  if (diffDays(r.startDate, today) < 0) return 'upcoming';
  if (diffDays(routineEndDate(r), today) > 0) return 'finished';
  return 'active';
}

/** 1-based day number of today within the routine, clamped to its range. */
export function dayNumber(r: Routine, today: DateKey): number {
  return Math.min(r.durationDays, Math.max(0, diffDays(r.startDate, today) + 1));
}

export interface RoutineStats {
  currentStreak: number;
  bestStreak: number;
  /** 0..1 of all tasks scheduled so far, today included */
  completion: number;
  dayNumber: number;
  daysLeft: number;
  status: RoutineStatus;
  /** Per-task consistency, grouped by title so copied tasks count together */
  habits: { title: string; done: number; scheduled: number; rate: number }[];
}

export function computeStats(r: Routine, c: Completions, today: DateKey): RoutineStats {
  const status = routineStatus(r, today);
  const lastDay = status === 'finished' ? routineEndDate(r) : today;
  const elapsed = status === 'upcoming' ? 0 : diffDays(r.startDate, lastDay) + 1;

  let run = 0;
  let best = 0;
  let totalScheduled = 0;
  let totalDone = 0;
  const habits = new Map<string, { title: string; done: number; scheduled: number }>();

  for (let i = 0; i < elapsed; i++) {
    const date = addDays(r.startDate, i);
    const tasks = tasksForDate(r, date);
    if (tasks.length === 0) continue; // off day: neither breaks nor extends a streak
    const ids = new Set(doneIdsFor(c, r.id, date));
    const done = tasks.filter((t) => ids.has(t.id)).length;
    const isToday = date === today;
    const complete = done >= tasks.length;

    totalScheduled += tasks.length;
    totalDone += done;

    for (const t of tasks) {
      const key = t.title.trim().toLowerCase();
      const h = habits.get(key) ?? { title: t.title.trim(), done: 0, scheduled: 0 };
      h.scheduled += 1;
      if (ids.has(t.id)) h.done += 1;
      habits.set(key, h);
    }

    if (complete) {
      run += 1;
      best = Math.max(best, run);
    } else if (!isToday) {
      run = 0;
    }
  }

  const dn = dayNumber(r, today);
  return {
    currentStreak: run,
    bestStreak: best,
    completion: totalScheduled ? totalDone / totalScheduled : 0,
    dayNumber: dn,
    daysLeft: status === 'upcoming' ? r.durationDays : Math.max(0, r.durationDays - dn),
    status,
    habits: [...habits.values()]
      .map((h) => ({ ...h, rate: h.scheduled ? h.done / h.scheduled : 0 }))
      .sort((a, b) => b.rate - a.rate),
  };
}

export function totalTaskCount(r: Routine): number {
  if (r.mode === 'daily') return r.daily.length;
  return r.activeDays.reduce((n, d) => n + (r.weekly[d]?.length ?? 0), 0);
}

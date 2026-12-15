import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { computeStats, dayLevel, dayStat, routineEndDate } from '../store/routineLogic';
import type { Completions, Routine } from '../store/types';
import { Theme, routineColor, useTheme } from '../theme';
import { DateKey, WEEKDAY_LETTER, addDays, diffDays, fromKey, shortDate, weekdayIndex } from '../utils/date';
import { ProgressRing } from './ui';

/** Mix a hex colour with another (for heatmap levels). */
export function mix(hex: string, base: string, amount: number) {
  const p = (h: string) => {
    const n = h.replace('#', '');
    return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  };
  const a = p(hex);
  const b = p(base);
  const c = a.map((v, i) => Math.round(v * amount + b[i] * (1 - amount)));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function levelColors(t: Theme, color: string) {
  return [t.line, mix(color, t.line, 0.35), mix(color, t.line, 0.65), color];
}

/* ---------- Today screen: last 7 days as rings + streak ---------- */
export function WeekRingsCard({
  routine,
  completions,
  today,
  onPress,
}: {
  routine: Routine;
  completions: Completions;
  today: DateKey;
  onPress: () => void;
}) {
  const t = useTheme();
  const color = routineColor(t, routine.color);
  const stats = computeStats(routine, completions, today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${routine.name}, day ${stats.dayNumber} of ${routine.durationDays}, ${stats.currentStreak} day streak. Open progress`}
      style={({ pressed }) => [styles.weekCard, { backgroundColor: t.card, ...(t.shadow as object) }, pressed && { opacity: 0.85 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.weekTitle, { color: t.text }]} numberOfLines={1}>
          {routine.emoji} {routine.name}
          <Text style={{ color: t.sub, fontWeight: '500' }}>  ·  Day {stats.dayNumber} of {routine.durationDays}</Text>
        </Text>
        <View style={styles.ringsRow}>
          {days.map((d) => {
            const s = dayStat(routine, completions, d);
            const isToday = d === today;
            const off = s.total === 0;
            return (
              <View key={d} style={styles.ringCol}>
                <ProgressRing
                  size={24}
                  stroke={3.5}
                  progress={off ? 0 : s.done / s.total}
                  color={color}
                  track={off ? 'transparent' : t.line}
                >
                  {off && <View style={[styles.offDot, { backgroundColor: t.line }]} />}
                </ProgressRing>
                <Text style={[styles.ringLabel, { color: isToday ? t.text : t.sub }]}>
                  {isToday ? 'Today' : WEEKDAY_LETTER[weekdayIndex(d)]}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
      <View style={[styles.streak, { borderLeftColor: t.line }]}>
        <Text style={{ fontSize: 20 }}>🔥</Text>
        <Text style={[styles.streakNum, { color: t.text }]}>{stats.currentStreak}</Text>
        <Text style={[styles.streakLbl, { color: t.sub }]}>streak</Text>
      </View>
    </Pressable>
  );
}

/* ---------- Routines list: compact recent-days strip (mini heatmap) ---------- */
export function DayStrip({ routine, completions, today }: { routine: Routine; completions: Completions; today: DateKey }) {
  const t = useTheme();
  const colors = levelColors(t, routineColor(t, routine.color));
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 12));
  return (
    <View style={styles.strip} accessible accessibilityLabel="Last two weeks">
      {days.map((d) => {
        const inRange = diffDays(routine.startDate, d) >= 0 && diffDays(d, routineEndDate(routine)) >= 0;
        const s = dayStat(routine, completions, d);
        const future = d > today;
        const off = inRange && s.total === 0;
        return (
          <View
            key={d}
            style={[
              styles.stripCell,
              future || !inRange
                ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.line, opacity: inRange ? 1 : 0.4 }
                : off
                  ? { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: t.line }
                  : { backgroundColor: colors[dayLevel(s)] },
              d === today && { borderWidth: 2, borderStyle: 'solid', borderColor: t.text },
            ]}
          />
        );
      })}
    </View>
  );
}

/* ---------- Routines list: this week for weekday-based routines ---------- */
export function WeekGrid({ routine, completions, today }: { routine: Routine; completions: Completions; today: DateKey }) {
  const t = useTheme();
  const color = routineColor(t, routine.color);
  const monday = addDays(today, -weekdayIndex(today));
  return (
    <View style={styles.weekGrid}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i);
        const s = dayStat(routine, completions, d);
        const active = routine.activeDays.includes(i);
        const done = s.total > 0 && s.done >= s.total;
        const isToday = d === today;
        return (
          <View key={i} style={styles.weekGridCol}>
            <View
              style={[
                styles.weekBox,
                !active || s.total === 0
                  ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.line }
                  : done
                    ? { backgroundColor: color }
                    : isToday
                      ? { borderWidth: 2, borderColor: color }
                      : { backgroundColor: s.done ? mix(color, t.line, 0.4) : t.line },
              ]}
            >
              {done ? (
                <Text style={styles.weekBoxCheck}>✓</Text>
              ) : s.total > 0 && (isToday || s.done > 0) ? (
                <Text style={[styles.weekBoxText, { color: isToday ? color : t.text }]}>
                  {s.done}/{s.total}
                </Text>
              ) : null}
            </View>
            <Text style={[styles.weekGridLbl, { color: isToday ? t.text : t.sub, opacity: active ? 1 : 0.5 }]}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/* ---------- Progress screen: calendar heatmap across the routine ---------- */
export function Heatmap({
  routine,
  completions,
  today,
  selected,
  onSelect,
}: {
  routine: Routine;
  completions: Completions;
  today: DateKey;
  selected: DateKey | null;
  onSelect: (d: DateKey) => void;
}) {
  const t = useTheme();
  const colors = levelColors(t, routineColor(t, routine.color));
  const lead = weekdayIndex(routine.startDate);
  const cells: (DateKey | null)[] = Array.from({ length: lead }, () => null);
  for (let i = 0; i < routine.durationDays; i++) cells.push(addDays(routine.startDate, i));
  while (cells.length % 7) cells.push(null);
  const rows = cells.length / 7;

  return (
    <View>
      <View style={styles.hmRow}>
        {WEEKDAY_LETTER.map((l, i) => (
          <Text key={i} style={[styles.hmDow, { color: t.sub }]}>
            {l}
          </Text>
        ))}
      </View>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={styles.hmRow}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={styles.hmCell} />;
            const s = dayStat(routine, completions, d);
            const future = d > today;
            const off = s.total === 0;
            const lvl = dayLevel(s);
            const isToday = d === today;
            const isSel = d === selected;
            const label = `${shortDate(d)}: ${off ? 'rest day' : future ? `${s.total} tasks planned` : `${s.done} of ${s.total} done`}`;
            return (
              <Pressable
                key={i}
                onPress={() => onSelect(d)}
                accessibilityRole="button"
                accessibilityLabel={label}
                style={styles.hmCell}
              >
                <View
                  style={[
                    styles.hmInner,
                    future
                      ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.line }
                      : off
                        ? { borderWidth: 1.5, borderColor: t.line }
                        : { backgroundColor: colors[lvl] },
                    isToday && { borderWidth: 2, borderStyle: 'solid', borderColor: t.text },
                    isSel && !isToday && { borderWidth: 2, borderStyle: 'solid', borderColor: t.accent },
                  ]}
                >
                  <Text
                    style={[
                      styles.hmNum,
                      { color: !future && !off && lvl === 3 ? '#fff' : future || off ? t.faint : t.sub },
                    ]}
                  >
                    {fromKey(d).getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={styles.legend}>
        <Text style={[styles.legendText, { color: t.sub }]}>Less</Text>
        {colors.map((c, i) => (
          <View key={i} style={[styles.legendBox, { backgroundColor: c }]} />
        ))}
        <Text style={[styles.legendText, { color: t.sub }]}>All done</Text>
      </View>
    </View>
  );
}

/* ---------- Progress screen: per-task consistency ---------- */
export function HabitBars({ habits, color }: { habits: { title: string; rate: number; scheduled: number }[]; color: string }) {
  const t = useTheme();
  if (!habits.length) {
    return <Text style={{ color: t.sub, fontSize: 14 }}>Stats appear after your first day.</Text>;
  }
  return (
    <View style={{ gap: 12 }}>
      {habits.map((h) => {
        const pct = Math.round(h.rate * 100);
        const weak = h.scheduled > 0 && pct < 60;
        const c = weak ? t.fire : color;
        return (
          <View key={h.title} accessible accessibilityLabel={`${h.title}: ${h.scheduled ? `${pct} percent` : 'not started'}`}>
            <View style={styles.habitHead}>
              <Text style={[styles.habitTitle, { color: t.text }]} numberOfLines={1}>
                {h.title}
              </Text>
              <Text style={[styles.habitPct, { color: weak ? t.fire : t.sub }]}>{h.scheduled ? `${pct}%` : '—'}</Text>
            </View>
            <View style={[styles.bar, { backgroundColor: t.line }]}>
              <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: c }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function ProgressBar({ value, color }: { value: number; color: string }) {
  const t = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: t.line }]}>
      <View style={[styles.barFill, { width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  weekCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 },
  weekTitle: { fontSize: 13.5, fontWeight: '700' },
  ringsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9, paddingRight: 8 },
  ringCol: { alignItems: 'center', gap: 4 },
  ringLabel: { fontSize: 10.5, fontWeight: '600' },
  offDot: { width: 5, height: 5, borderRadius: 3 },
  streak: { alignItems: 'center', paddingLeft: 12, borderLeftWidth: StyleSheet.hairlineWidth, minWidth: 54 },
  streakNum: { fontSize: 15, fontWeight: '800' },
  streakLbl: { fontSize: 10, fontWeight: '600' },
  strip: { flexDirection: 'row', gap: 4, marginTop: 12 },
  stripCell: { flex: 1, aspectRatio: 1, borderRadius: 5 },
  weekGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  weekGridCol: { alignItems: 'center', gap: 5 },
  weekBox: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  weekBoxCheck: { color: '#fff', fontWeight: '800', fontSize: 14 },
  weekBoxText: { fontSize: 10.5, fontWeight: '700' },
  weekGridLbl: { fontSize: 11, fontWeight: '600' },
  hmRow: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  hmDow: { flex: 1, textAlign: 'center', fontSize: 10.5, fontWeight: '700' },
  hmCell: { flex: 1, aspectRatio: 1 },
  hmInner: { flex: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  hmNum: { fontSize: 11, fontWeight: '600' },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5, marginTop: 6 },
  legendText: { fontSize: 11 },
  legendBox: { width: 11, height: 11, borderRadius: 3 },
  habitHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, gap: 10 },
  habitTitle: { fontSize: 14, flex: 1 },
  habitPct: { fontSize: 13.5, fontWeight: '700' },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
});

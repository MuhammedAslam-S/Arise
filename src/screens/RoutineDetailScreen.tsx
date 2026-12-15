import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { NavBar } from '../components/NavBar';
import { HabitBars, Heatmap } from '../components/RoutineVisuals';
import { SecondaryButton } from '../components/ui';
import { computeStats, dayStat, routineEndDate, tasksForDate } from '../store/routineLogic';
import { useStore } from '../store/store';
import type { Routine } from '../store/types';
import { routineColor, useTheme } from '../theme';
import { DateKey, relativeLabel, shortDate } from '../utils/date';
import { daysSummary } from './RoutinesScreen';

export function RoutineDetailScreen({
  routine,
  onBack,
  onEdit,
}: {
  routine: Routine;
  onBack: () => void;
  onEdit: () => void;
}) {
  const t = useTheme();
  const { state, today } = useStore();
  const [selected, setSelected] = useState<DateKey | null>(null);
  const stats = computeStats(routine, state.completions, today);
  const color = routineColor(t, routine.color);

  const sel = selected ?? today;
  const selStat = dayStat(routine, state.completions, sel);
  const selTasks = tasksForDate(routine, sel);
  const doneIds = new Set(state.completions[routine.id]?.[sel] ?? []);
  const inRange = sel >= routine.startDate && sel <= routineEndDate(routine);

  return (
    <View style={{ flex: 1 }}>
      <NavBar
        title={routine.name}
        left={{ label: 'Routines', back: true, onPress: onBack }}
        right={{ label: 'Edit', onPress: onEdit, accessibilityLabel: 'Edit routine tasks' }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(250)} style={styles.stats}>
          <Stat value={`🔥 ${stats.currentStreak}`} label="Current streak" color={t.fire} />
          <Stat value={`${Math.round(stats.completion * 100)}%`} label="Completion" />
          <Stat
            value={stats.status === 'upcoming' ? '—' : `${stats.dayNumber}`}
            suffix={`/${routine.durationDays}`}
            label={stats.status === 'finished' ? 'Finished' : stats.status === 'upcoming' ? `Starts ${shortDate(routine.startDate)}` : 'Days in'}
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(60).duration(250)} style={[styles.card, { backgroundColor: t.card, ...(t.shadow as object) }]}>
          <View style={styles.cardHead}>
            <Text style={[styles.cardTitle, { color: t.text }]}>{routine.durationDays}-day journey</Text>
            <Text style={[styles.cardSub, { color: t.sub }]}>
              {shortDate(routine.startDate)} → {shortDate(routineEndDate(routine))}
            </Text>
          </View>
          <Heatmap routine={routine} completions={state.completions} today={today} selected={selected} onSelect={setSelected} />
          <View style={[styles.dayInfo, { backgroundColor: t.dark ? t.card2 : t.bg }]} accessibilityLiveRegion="polite">
            <Text style={[styles.dayInfoTitle, { color: t.text }]}>
              {relativeLabel(sel, today)}
              {sel !== today && relativeLabel(sel, today) !== shortDate(sel) ? ` · ${shortDate(sel)}` : ''}
              <Text style={{ color: t.sub, fontWeight: '500' }}>
                {'  '}
                {!inRange
                  ? 'outside routine'
                  : selStat.total === 0
                    ? 'rest day'
                    : sel > today
                      ? `${selStat.total} planned`
                      : `${selStat.done}/${selStat.total} done`}
              </Text>
            </Text>
            {selTasks.length > 0 && (
              <Text style={[styles.dayInfoList, { color: t.sub }]} numberOfLines={3}>
                {selTasks.map((x) => `${doneIds.has(x.id) ? '✓' : '○'} ${x.title}`).join('   ')}
              </Text>
            )}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).duration(250)} style={[styles.card, { backgroundColor: t.card, ...(t.shadow as object) }]}>
          <View style={styles.cardHead}>
            <Text style={[styles.cardTitle, { color: t.text }]}>Habit consistency</Text>
            <Text style={[styles.cardSub, { color: t.sub }]}>Best streak {stats.bestStreak}</Text>
          </View>
          <HabitBars habits={stats.habits} color={color} />
        </Animated.View>

        <Text style={[styles.footnote, { color: t.sub }]}>
          {routine.mode === 'daily' ? 'Same every day' : 'Different by weekday'} · {daysSummary(routine)}
        </Text>
        <SecondaryButton label="Edit tasks" icon="create-outline" tone="accent" onPress={onEdit} style={{ marginTop: 10 }} />
      </ScrollView>
    </View>
  );
}

function Stat({ value, suffix, label, color }: { value: string; suffix?: string; label: string; color?: string }) {
  const t = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: t.card, ...(t.shadow as object) }]} accessible accessibilityLabel={`${label}: ${value}${suffix ?? ''}`}>
      <Text style={[styles.statValue, { color: color ?? t.text }]}>
        {value}
        {suffix && <Text style={{ fontSize: 14, color: t.sub }}>{suffix}</Text>}
      </Text>
      <Text style={[styles.statLabel, { color: t.sub }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 60 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, borderRadius: 16, padding: 12 },
  statValue: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  statLabel: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  card: { borderRadius: 20, padding: 14, marginTop: 10 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  cardSub: { fontSize: 12.5 },
  dayInfo: { borderRadius: 12, padding: 10, marginTop: 10 },
  dayInfoTitle: { fontSize: 13.5, fontWeight: '700' },
  dayInfoList: { fontSize: 12.5, marginTop: 4, lineHeight: 18 },
  footnote: { textAlign: 'center', fontSize: 12.5, marginTop: 16 },
});

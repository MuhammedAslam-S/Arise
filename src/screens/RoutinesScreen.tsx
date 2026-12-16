import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { EmptyState } from '../components/EmptyState';
import { DayStrip, ProgressBar, WeekGrid } from '../components/RoutineVisuals';
import { PressableScale, SecondaryButton, haptic } from '../components/ui';
import { computeStats, totalTaskCount } from '../store/routineLogic';
import { useStore } from '../store/store';
import type { Routine } from '../store/types';
import { routineColor, useTheme } from '../theme';
import { WEEKDAY_SHORT, shortDate } from '../utils/date';

export function daysSummary(r: Routine) {
  const d = [...r.activeDays].sort();
  if (d.length === 7) return 'Every day';
  if (d.join() === '0,1,2,3,4') return 'Mon–Fri';
  if (d.join() === '5,6') return 'Weekends';
  return d.map((i) => WEEKDAY_SHORT[i]).join(' · ');
}

export function RoutinesScreen({
  header,
  onOpen,
  onMenu,
  onCreate,
}: {
  header: React.ReactElement;
  onOpen: (r: Routine) => void;
  onMenu: (r: Routine) => void;
  onCreate: () => void;
}) {
  const t = useTheme();
  const { state, today } = useStore();
  const order = { active: 0, upcoming: 1, finished: 2 } as const;
  const routines = state.routines
    .map((r) => ({ r, s: computeStats(r, state.completions, today) }))
    .sort((a, b) => order[a.s.status] - order[b.s.status] || a.r.createdAt - b.r.createdAt);

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {header}
      {routines.length === 0 && (
        <EmptyState
          kind="routines"
          title="Build a routine"
          message={'Set a target — like 30 days of morning habits or a weekly study plan — and track your streak.'}
        />
      )}
      {routines.map(({ r, s }, idx) => {
        const color = routineColor(t, r.color);
        const sub =
          r.mode === 'daily'
            ? `Same every day · ${r.daily.length} task${r.daily.length === 1 ? '' : 's'}`
            : `Different by weekday · ${daysSummary(r)}`;
        const progressLabel =
          s.status === 'upcoming'
            ? `Starts ${shortDate(r.startDate)}`
            : s.status === 'finished'
              ? `Finished · ${Math.round(s.completion * 100)}% complete`
              : `Day ${s.dayNumber} of ${r.durationDays}`;
        const rightLabel =
          s.status === 'active' ? `${s.daysLeft} day${s.daysLeft === 1 ? '' : 's'} left` : `${r.durationDays} days`;
        return (
          <Animated.View key={r.id} entering={FadeInDown.delay(idx * 40).duration(260)}>
            <PressableScale
              onPress={() => onOpen(r)}
              onLongPress={() => {
                haptic.light();
                onMenu(r);
              }}
              delayLongPress={350}
              accessibilityRole="button"
              accessibilityLabel={`${r.name}. ${sub}. ${progressLabel}. ${s.currentStreak} day streak`}
              accessibilityHint="Opens progress. Touch and hold for more options."
              accessibilityActions={[{ name: 'longpress', label: 'More options' }]}
              onAccessibilityAction={(e) => {
                if (e.nativeEvent.actionName === 'longpress') onMenu(r);
              }}
              style={[styles.card, { backgroundColor: t.card, ...(t.shadow as object) }, s.status === 'finished' && { opacity: 0.7 }]}
            >
              <View style={styles.cardHead}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
                    {r.emoji} {r.name}
                  </Text>
                  <Text style={[styles.sub, { color: t.sub }]}>{sub}</Text>
                </View>
                <Text style={[styles.streak, { color: t.fire }]}>🔥 {s.currentStreak}</Text>
              </View>
              <View style={styles.progressHead}>
                <Text style={[styles.progressLabel, { color: t.text }]}>{progressLabel}</Text>
                <Text style={[styles.progressRight, { color: t.sub }]}>{rightLabel}</Text>
              </View>
              <ProgressBar value={s.status === 'upcoming' ? 0 : s.dayNumber / r.durationDays} color={color} />
              {totalTaskCount(r) === 0 ? (
                <View style={[styles.hint, { backgroundColor: t.accentSoft }]}>
                  <Ionicons name="add-circle-outline" size={16} color={t.accent} />
                  <Text style={{ color: t.accent, fontWeight: '600', fontSize: 13 }}>Add tasks to start this routine</Text>
                </View>
              ) : r.mode === 'daily' ? (
                <DayStrip routine={r} completions={state.completions} today={today} />
              ) : (
                <WeekGrid routine={r} completions={state.completions} today={today} />
              )}
            </PressableScale>
          </Animated.View>
        );
      })}
      <SecondaryButton label="New Routine" icon="add" tone="accent" dashed onPress={onCreate} style={{ marginTop: 4 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 140, gap: 10 },
  card: { borderRadius: 20, padding: 16 },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  name: { fontSize: 17, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 3 },
  streak: { fontSize: 14, fontWeight: '800' },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, marginBottom: 7 },
  progressLabel: { fontSize: 12.5, fontWeight: '700' },
  progressRight: { fontSize: 12.5, fontWeight: '600' },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, padding: 10, borderRadius: 10 },
});

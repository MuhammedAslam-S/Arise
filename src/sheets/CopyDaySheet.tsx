import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { Chip, PrimaryButton, Segmented, haptic } from '../components/ui';
import type { Routine } from '../store/types';
import { useTheme } from '../theme';
import { WEEKDAY_LETTER, WEEKDAY_LONG } from '../utils/date';

export interface CopyRequest {
  sourceDay: number;
  /** Pre-select only these tasks (copying a single task). Undefined = all. */
  taskIds?: string[];
}

export interface CopyResult {
  targets: number[];
  taskIds: string[];
  replace: boolean;
}

export function CopyDaySheet({
  routine,
  request,
  onClose,
  onCopy,
}: {
  routine: Routine;
  request: CopyRequest | null;
  onClose: () => void;
  onCopy: (sourceDay: number, r: CopyResult) => void;
}) {
  const t = useTheme();
  const [snap, setSnap] = useState(request);
  const [targets, setTargets] = useState<number[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [replace, setReplace] = useState<'add' | 'replace'>('add');

  // New request → reset the form (adjusting state during render).
  if (request && request !== snap) {
    setSnap(request);
    setTargets([]);
    setReplace('add');
    setSelected(request.taskIds ?? (routine.weekly[request.sourceDay] ?? []).map((x) => x.id));
  }

  if (!snap) return null;
  const src = snap.sourceDay;
  const tasks = routine.weekly[src] ?? [];
  const toggleTarget = (d: number) => {
    haptic.select();
    setTargets((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));
  };
  const pick = (days: number[]) => setTargets(days.filter((d) => d !== src));
  const n = selected.length;
  const targetText =
    targets.length === 0 ? '' : targets.length === 1 ? WEEKDAY_LONG[targets[0]] : `${targets.length} days`;
  const anyTargetHasTasks = targets.some((d) => (routine.weekly[d]?.length ?? 0) > 0);
  const anyOff = targets.some((d) => !routine.activeDays.includes(d));

  return (
    <Sheet visible={!!request} onClose={onClose} accessibilityLabel={`Copy ${WEEKDAY_LONG[src]}`}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: t.text }]}>
          {snap.taskIds?.length === 1 ? 'Copy task' : `Copy ${WEEKDAY_LONG[src]}`}
        </Text>
        <Text style={[styles.sub, { color: t.sub }]} numberOfLines={2}>
          {tasks.length} task{tasks.length === 1 ? '' : 's'} · {tasks.map((x) => x.title).join(', ')}
        </Text>

        <Text style={[styles.label, { color: t.sub }]}>Copy to</Text>
        <View style={styles.days}>
          {WEEKDAY_LETTER.map((l, d) => {
            const isSrc = d === src;
            const on = targets.includes(d);
            const count = routine.weekly[d]?.length ?? 0;
            const off = !routine.activeDays.includes(d);
            return (
              <Pressable
                key={d}
                disabled={isSrc}
                onPress={() => toggleTarget(d)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on, disabled: isSrc }}
                accessibilityLabel={`${WEEKDAY_LONG[d]}${isSrc ? ', source day' : off ? ', rest day' : `, ${count} tasks`}`}
                style={[
                  styles.day,
                  { backgroundColor: on ? t.accent : t.card2, opacity: isSrc ? 0.35 : 1 },
                ]}
              >
                <Text style={[styles.dayL, { color: on ? '#fff' : t.text }]}>{l}</Text>
                <Text style={[styles.dayS, { color: on ? 'rgba(255,255,255,0.85)' : t.sub }]}>
                  {isSrc ? 'from' : on ? '✓' : off ? 'off' : count ? count : '—'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.quick}>
          <Chip label="All weekdays" onPress={() => pick([0, 1, 2, 3, 4])} />
          <Chip label="All active days" onPress={() => pick(routine.activeDays)} />
          <Chip label="Clear" onPress={() => setTargets([])} />
        </View>
        {anyOff && (
          <Text style={[styles.note, { color: t.sub }]}>Rest days you pick will be switched on.</Text>
        )}

        {anyTargetHasTasks && (
          <>
            <Text style={[styles.label, { color: t.sub }]}>If the day already has tasks</Text>
            <Segmented
              value={replace}
              onChange={setReplace}
              options={[
                { value: 'add', label: 'Add to them' },
                { value: 'replace', label: 'Replace them' },
              ]}
            />
          </>
        )}

        {tasks.length > 1 && (
          <>
            <Text style={[styles.label, { color: t.sub }]}>Tasks to copy</Text>
            <View style={{ gap: 2 }}>
              {tasks.map((task) => {
                const on = selected.includes(task.id);
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => setSelected((cur) => (on ? cur.filter((x) => x !== task.id) : [...cur, task.id]))}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={task.title}
                    style={styles.taskRow}
                  >
                    <View style={[styles.check, { borderColor: on ? t.accent : t.sub, backgroundColor: on ? t.accent : 'transparent' }]}>
                      {on && <Ionicons name="checkmark" size={14} color="#fff" />}
                    </View>
                    <Text style={{ color: on ? t.text : t.sub, fontSize: 15, flex: 1 }} numberOfLines={1}>
                      {task.title}
                    </Text>
                    {task.time && <Text style={{ color: t.sub, fontSize: 12.5, fontWeight: '600' }}>{task.time}</Text>}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <PrimaryButton
          style={{ marginTop: 18 }}
          disabled={targets.length === 0 || n === 0}
          label={
            targets.length === 0
              ? 'Pick a day to copy to'
              : `Copy ${n} task${n === 1 ? '' : 's'} to ${targetText}`
          }
          onPress={() => {
            onCopy(src, { targets, taskIds: selected, replace: replace === 'replace' });
            onClose();
          }}
        />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  sub: { fontSize: 13.5, marginTop: 4 },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 18, marginBottom: 8 },
  days: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12, minHeight: 52, justifyContent: 'center' },
  dayL: { fontSize: 15, fontWeight: '700' },
  dayS: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  note: { fontSize: 12.5, marginTop: 8 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});

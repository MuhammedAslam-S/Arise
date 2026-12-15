import { Ionicons } from '@expo/vector-icons';
import { noOutline } from '../components/webStyles';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CalendarPicker } from '../components/CalendarPicker';
import { NavBar } from '../components/NavBar';
import { Chip, PrimaryButton, SectionLabel, haptic } from '../components/ui';
import { makeId, useStore } from '../store/store';
import type { Routine, RoutineMode, RoutineTask } from '../store/types';
import { ROUTINE_COLORS, routineColor, useTheme } from '../theme';
import { WEEKDAY_LETTER, WEEKDAY_SHORT, addDays, relativeLabel, shortDate } from '../utils/date';

const EMOJIS = ['☀️', '📚', '💪', '🧘', '💧', '🏃', '🎯', '✍️', '🥗', '😴', '🎸', '💼'];
const DURATIONS = [7, 14, 21, 30, 60, 90];

function cloneTasks(list: RoutineTask[]): RoutineTask[] {
  return list.map((t) => ({ ...t, id: makeId('rt') }));
}

/** Create a routine, or edit an existing routine's details. */
export function RoutineFormScreen({
  routine,
  onCancel,
  onSaved,
}: {
  routine: Routine | null;
  onCancel: () => void;
  onSaved: (r: Routine, created: boolean) => void;
}) {
  const t = useTheme();
  const { dispatch, today } = useStore();
  const [name, setName] = useState(routine?.name ?? '');
  const [emoji, setEmoji] = useState(routine?.emoji ?? EMOJIS[0]);
  const [color, setColor] = useState<string>(routine?.color ?? ROUTINE_COLORS[0]);
  const [duration, setDuration] = useState(routine?.durationDays ?? 30);
  const [customText, setCustomText] = useState(
    routine && !DURATIONS.includes(routine.durationDays) ? String(routine.durationDays) : '',
  );
  const [custom, setCustom] = useState(!!routine && !DURATIONS.includes(routine.durationDays));
  const [start, setStart] = useState(routine?.startDate ?? today);
  const [showCal, setShowCal] = useState(false);
  const [mode, setMode] = useState<RoutineMode>(routine?.mode ?? 'daily');
  const [days, setDays] = useState<number[]>(routine?.activeDays ?? [0, 1, 2, 3, 4, 5, 6]);

  const customValid = !custom || (Number(customText) >= 1 && Number(customText) <= 365);
  const valid = name.trim().length > 0 && days.length > 0 && customValid;
  const end = addDays(start, duration - 1);

  const toggleDay = (d: number) => {
    haptic.select();
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));
  };

  const save = () => {
    if (!valid) return;
    let daily = routine?.daily ?? [];
    let weekly = routine?.weekly ?? Array.from({ length: 7 }, () => [] as RoutineTask[]);
    if (routine && routine.mode !== mode) {
      if (mode === 'weekly') {
        // Start each active weekday with a copy of the daily list.
        weekly = Array.from({ length: 7 }, (_, i) => (days.includes(i) ? cloneTasks(routine.daily) : []));
      } else {
        const firstDay = routine.activeDays.find((d) => routine.weekly[d]?.length) ?? 0;
        daily = cloneTasks(routine.weekly[firstDay] ?? []);
      }
    }
    const r: Routine = {
      id: routine?.id ?? makeId('routine'),
      name: name.trim(),
      emoji,
      color,
      mode,
      startDate: start,
      durationDays: duration,
      activeDays: days,
      daily,
      weekly,
      createdAt: routine?.createdAt ?? Date.now(),
    };
    dispatch({ type: 'upsertRoutine', routine: r });
    haptic.success();
    onSaved(r, !routine);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <NavBar
        title={routine ? 'Routine Details' : 'New Routine'}
        left={{ label: 'Cancel', onPress: onCancel }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <SectionLabel>Name</SectionLabel>
        <View style={[styles.inputWrap, { backgroundColor: t.card2 }]}>
          <Text style={{ fontSize: 20 }}>{emoji}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Morning Routine"
            placeholderTextColor={t.faint}
            style={[styles.input, noOutline, { color: t.text }]}
            autoFocus={!routine}
            maxLength={60}
            returnKeyType="done"
            accessibilityLabel="Routine name"
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.emojiRow}>
          {EMOJIS.map((e) => (
            <Pressable
              key={e}
              onPress={() => setEmoji(e)}
              accessibilityRole="button"
              accessibilityLabel={`Icon ${e}`}
              accessibilityState={{ selected: e === emoji }}
              style={[styles.emoji, { backgroundColor: e === emoji ? t.accentSoft : 'transparent', borderColor: e === emoji ? t.accent : 'transparent' }]}
            >
              <Text style={{ fontSize: 20 }}>{e}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.colorRow}>
          {ROUTINE_COLORS.map((c, i) => {
            const on = c === color;
            return (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                accessibilityRole="button"
                accessibilityLabel={`Colour ${i + 1}`}
                accessibilityState={{ selected: on }}
                hitSlop={6}
                style={[styles.colorOuter, { borderColor: on ? routineColor(t, c) : 'transparent' }]}
              >
                <View style={[styles.colorDot, { backgroundColor: routineColor(t, c) }]} />
              </Pressable>
            );
          })}
        </View>

        <SectionLabel>Run for</SectionLabel>
        <View style={styles.chips}>
          {DURATIONS.map((d) => (
            <Chip
              key={d}
              label={`${d} days`}
              selected={!custom && duration === d}
              onPress={() => {
                setCustom(false);
                setDuration(d);
              }}
            />
          ))}
          <Chip label="Custom…" selected={custom} onPress={() => setCustom(true)} />
        </View>
        {custom && (
          <View style={[styles.inputWrap, { backgroundColor: t.card2, marginTop: 10 }]}>
            <TextInput
              value={customText}
              onChangeText={(v) => {
                const clean = v.replace(/[^0-9]/g, '').slice(0, 3);
                setCustomText(clean);
                const n = Number(clean);
                if (n >= 1 && n <= 365) setDuration(n);
              }}
              placeholder="Number of days (1–365)"
              placeholderTextColor={t.faint}
              keyboardType="number-pad"
              style={[styles.input, noOutline, { color: t.text }]}
              autoFocus
              accessibilityLabel="Custom number of days"
            />
            <Text style={{ color: t.sub, fontWeight: '600' }}>days</Text>
          </View>
        )}
        {!customValid && <Text style={[styles.note, { color: t.danger }]}>Enter between 1 and 365 days.</Text>}

        <SectionLabel>Starts</SectionLabel>
        <View style={styles.chips}>
          <Chip label="Today" selected={start === today && !showCal} onPress={() => { setShowCal(false); setStart(today); }} />
          <Chip
            label="Tomorrow"
            selected={start === addDays(today, 1) && !showCal}
            onPress={() => { setShowCal(false); setStart(addDays(today, 1)); }}
          />
          <Chip
            label={start !== today && start !== addDays(today, 1) ? relativeLabel(start, today) : 'Pick date…'}
            icon="calendar-number-outline"
            selected={showCal || (start !== today && start !== addDays(today, 1))}
            onPress={() => setShowCal((v) => !v)}
          />
        </View>
        {showCal && (
          <View style={{ marginTop: 8 }}>
            <CalendarPicker value={start} onChange={(d) => { setStart(d); setShowCal(false); }} />
          </View>
        )}
        <Text style={[styles.note, { color: t.sub }]}>
          {shortDate(start)} → {shortDate(end)} · {duration} days
        </Text>

        <SectionLabel>How does it repeat?</SectionLabel>
        <View style={{ gap: 8 }}>
          <ModeOption
            selected={mode === 'daily'}
            title="Same every day"
            desc="One task list that repeats daily. E.g. drink water, meditate."
            onPress={() => setMode('daily')}
          />
          <ModeOption
            selected={mode === 'weekly'}
            title="Different by weekday"
            desc="Plan Monday, Tuesday… separately. Repeats every week."
            onPress={() => setMode('weekly')}
          />
        </View>
        {routine && routine.mode !== mode && (
          <Text style={[styles.note, { color: t.sub }]}>
            {mode === 'weekly'
              ? 'Your current list will be copied to every active day.'
              : 'The first planned weekday’s list becomes the daily list.'}
          </Text>
        )}

        <SectionLabel>Active days</SectionLabel>
        <View style={styles.days}>
          {WEEKDAY_LETTER.map((l, i) => {
            const on = days.includes(i);
            return (
              <Pressable
                key={i}
                onPress={() => toggleDay(i)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={WEEKDAY_SHORT[i]}
                style={[styles.day, { backgroundColor: on ? t.accent : t.card, ...(on ? {} : (t.shadow as object)) }]}
              >
                <Text style={{ color: on ? '#fff' : t.sub, fontWeight: '700', fontSize: 15 }}>{l}</Text>
              </Pressable>
            );
          })}
        </View>
        {days.length === 0 && <Text style={[styles.note, { color: t.danger }]}>Pick at least one day.</Text>}
      </ScrollView>
      <View style={[styles.footer, { backgroundColor: t.bg }]}>
        <PrimaryButton
          label={routine ? 'Save changes' : 'Continue — add tasks'}
          onPress={save}
          disabled={!valid}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function ModeOption({ selected, title, desc, onPress }: { selected: boolean; title: string; desc: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => {
        haptic.select();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}. ${desc}`}
      style={[
        styles.option,
        { backgroundColor: selected ? t.accentSoft : t.card, borderColor: selected ? t.accent : t.line },
      ]}
    >
      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? t.accent : t.sub} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>{title}</Text>
        <Text style={{ color: t.sub, fontSize: 13, marginTop: 3, lineHeight: 18 }}>{desc}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 120 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 13, paddingHorizontal: 14, minHeight: 50 },
  input: { flex: 1, fontSize: 16, fontWeight: '600', paddingVertical: 12 },
  emojiRow: { gap: 6, paddingVertical: 10 },
  emoji: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  colorRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 4 },
  colorOuter: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  colorDot: { width: 24, height: 24, borderRadius: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: { fontSize: 13, marginTop: 8, marginHorizontal: 4 },
  option: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, borderWidth: 2, alignItems: 'flex-start' },
  days: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 },
});

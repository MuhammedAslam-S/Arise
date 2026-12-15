import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { DateKey, MONTHS_LONG, WEEKDAY_LETTER, fromKey, toKey } from '../utils/date';
import { IconButton } from './ui';

/** Compact month grid date picker (Monday-first). */
export function CalendarPicker({
  value,
  onChange,
  minDate,
}: {
  value: DateKey | null;
  onChange: (d: DateKey) => void;
  minDate?: DateKey;
}) {
  const t = useTheme();
  const initial = fromKey(value ?? minDate ?? toKey(new Date()));
  const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (DateKey | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toKey(new Date(month.getFullYear(), month.getMonth(), d)));
  while (cells.length % 7) cells.push(null);
  const today = toKey(new Date());

  return (
    <View>
      <View style={styles.head}>
        <IconButton
          icon="chevron-back"
          label="Previous month"
          onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
        />
        <Text style={[styles.month, { color: t.text }]}>
          {MONTHS_LONG[month.getMonth()]} {month.getFullYear()}
        </Text>
        <IconButton
          icon="chevron-forward"
          label="Next month"
          onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
        />
      </View>
      <View style={styles.grid}>
        {WEEKDAY_LETTER.map((l, i) => (
          <Text key={i} style={[styles.dow, { color: t.sub }]}>
            {l}
          </Text>
        ))}
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={styles.cell} />;
          const disabled = !!minDate && d < minDate;
          const sel = d === value;
          return (
            <Pressable
              key={i}
              disabled={disabled}
              onPress={() => onChange(d)}
              accessibilityRole="button"
              accessibilityState={{ selected: sel, disabled }}
              accessibilityLabel={fromKey(d).toDateString()}
              style={styles.cell}
            >
              <View
                style={[
                  styles.dayCircle,
                  sel && { backgroundColor: t.accent },
                  !sel && d === today && { borderWidth: 1.5, borderColor: t.accent },
                ]}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: sel || d === today ? '700' : '500',
                    color: sel ? '#fff' : disabled ? t.faint : t.text,
                  }}
                >
                  {fromKey(d).getDate()}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  month: { fontSize: 15, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dow: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 11, fontWeight: '700', paddingVertical: 4 },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
  dayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});

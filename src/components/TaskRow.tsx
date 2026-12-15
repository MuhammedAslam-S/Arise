import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pressable as GHPressable } from 'react-native-gesture-handler';
import ReanimatedSwipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { SharedValue, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useTheme } from '../theme';
import { Checkbox } from './Checkbox';
import { haptic } from './ui';

export interface MetaItem {
  key: string;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  color?: string;
  /** Render as a small tinted pill */
  pill?: { fg: string; bg: string };
}

interface Props {
  title: string;
  checked: boolean;
  ringColor: string;
  meta?: MetaItem[];
  onToggle: () => void;
  onPress?: () => void;
  onLongPress?: () => void;
  onDelete?: () => void;
  accessibilityHint?: string;
}

const COMPLETE_DELAY = 420;

/**
 * One task row. Checking it animates in place first (pop, strikethrough), then hands the
 * change to the store so the row glides into the Completed section.
 */
export const TaskRow = React.memo(function TaskRow({
  title,
  checked,
  ringColor,
  meta,
  onToggle,
  onPress,
  onLongPress,
  onDelete,
  accessibilityHint,
}: Props) {
  const t = useTheme();
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swipeRef = useRef<SwipeableMethods>(null);
  const shown = optimistic ?? checked;

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  // When the real value changes, drop the optimistic override.
  const [lastChecked, setLastChecked] = useState(checked);
  if (lastChecked !== checked) {
    setLastChecked(checked);
    setOptimistic(null);
  }

  const toggle = () => {
    if (timer.current) {
      // Second tap during the animation: cancel the pending change.
      clearTimeout(timer.current);
      timer.current = null;
      setOptimistic(null);
      return;
    }
    const next = !shown;
    if (next) haptic.success();
    else haptic.light();
    setOptimistic(next);
    timer.current = setTimeout(() => {
      timer.current = null;
      onToggle();
    }, next ? COMPLETE_DELAY : 120);
  };

  const row = (
    <View
      style={[
        styles.row,
        shown ? styles.rowDone : { backgroundColor: t.card, ...(t.shadow as object) },
      ]}
    >
      <Checkbox checked={shown} onToggle={toggle} ringColor={ringColor} label={`Mark "${title}" ${shown ? 'not done' : 'done'}`} />
      <GHPressable
        onPress={onPress}
        onLongPress={() => {
          if (!onLongPress) return;
          haptic.light();
          onLongPress();
        }}
        delayLongPress={350}
        accessibilityRole="button"
        accessibilityLabel={`${title}${shown ? ', completed' : ''}`}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [styles.body, pressed && { opacity: 0.6 }]}
      >
        <Text
          style={[
            styles.title,
            { color: shown ? t.sub : t.text },
            shown && { textDecorationLine: 'line-through', textDecorationColor: t.faint },
          ]}
          numberOfLines={3}
        >
          {title}
        </Text>
        {!!meta?.length && !shown && (
          <View style={styles.meta}>
            {meta.map((m) =>
              m.pill ? (
                <View key={m.key} style={[styles.pill, { backgroundColor: m.pill.bg }]}>
                  {m.icon && <Ionicons name={m.icon} size={11} color={m.pill.fg} />}
                  <Text style={[styles.pillText, { color: m.pill.fg }]} numberOfLines={1}>
                    {m.label}
                  </Text>
                </View>
              ) : (
                <View key={m.key} style={styles.metaItem}>
                  {m.icon && <Ionicons name={m.icon} size={12} color={m.color ?? t.sub} />}
                  <Text style={[styles.metaText, { color: m.color ?? t.sub }]}>{m.label}</Text>
                </View>
              ),
            )}
          </View>
        )}
      </GHPressable>
      {shown && meta?.some((m) => m.pill) && (
        <Ionicons name="repeat" size={14} color={t.faint} accessibilityElementsHidden />
      )}
    </View>
  );

  if (!onDelete) return row;

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      friction={1.6}
      rightThreshold={40}
      overshootRight={false}
      containerStyle={styles.swipeContainer}
      renderRightActions={(progress) => (
        <DeleteAction
          progress={progress}
          onPress={onDelete}
        />
      )}
    >
      {row}
    </ReanimatedSwipeable>
  );
});

function DeleteAction({ progress, onPress }: { progress: SharedValue<number>; onPress: () => void }) {
  const t = useTheme();
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.15, 1], [0, 0.8, 1]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.85, 1]) }],
  }));
  return (
    <Pressable
      onPress={() => {
        haptic.light();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel="Delete task"
      style={styles.delete}
    >
      <Animated.View style={[styles.deleteInner, { backgroundColor: t.danger }, style]}>
        <Ionicons name="trash-outline" size={22} color="#fff" />
        <Text style={styles.deleteText}>Delete</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  swipeContainer: { borderRadius: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 10,
    paddingRight: 6,
    borderRadius: 16,
    minHeight: 58,
  },
  rowDone: { backgroundColor: 'transparent', minHeight: 46 },
  body: { flex: 1, minWidth: 0, paddingVertical: 12, paddingRight: 10, alignSelf: 'stretch', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '500', lineHeight: 21 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12.5, fontWeight: '500' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  pillText: { fontSize: 11.5, fontWeight: '700' },
  delete: { width: 92, paddingLeft: 8 },
  deleteInner: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 3 },
  deleteText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});

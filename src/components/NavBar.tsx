import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

interface NavAction {
  label: string;
  onPress: () => void;
  back?: boolean;
  bold?: boolean;
  accessibilityLabel?: string;
}

export function NavBar({ title, left, right }: { title: string; left?: NavAction; right?: NavAction }) {
  const t = useTheme();
  const btn = (a: NavAction | undefined, align: 'flex-start' | 'flex-end') => (
    <View style={[styles.side, { alignItems: align }]}>
      {a && (
        <Pressable
          onPress={a.onPress}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={a.accessibilityLabel ?? a.label}
          style={({ pressed }) => [styles.btn, pressed && { opacity: 0.5 }]}
        >
          {a.back && <Ionicons name="chevron-back" size={22} color={t.accent} style={{ marginLeft: -6 }} />}
          <Text style={[styles.btnText, { color: t.accent, fontWeight: a.bold ? '700' : '500' }]} numberOfLines={1}>
            {a.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
  return (
    <View style={styles.bar}>
      {btn(left, 'flex-start')}
      <Text style={[styles.title, { color: t.text }]} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {btn(right, 'flex-end')}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 48 },
  side: { width: 96 },
  btn: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  btnText: { fontSize: 16 },
  title: { flex: 1, textAlign: 'center', fontSize: 16.5, fontWeight: '700' },
});

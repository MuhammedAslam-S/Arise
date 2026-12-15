import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { useTheme } from '../theme';

export interface ActionItem {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
}

export interface ActionMenu {
  title: string;
  subtitle?: string;
  actions: ActionItem[];
}

/** Long-press menu: every action works in place, without leaving the screen. */
export function ActionSheet({ menu, onClose }: { menu: ActionMenu | null; onClose: () => void }) {
  const t = useTheme();
  // Keep the last menu so the closing animation still has content.
  const [shown, setShown] = useState(menu);
  if (menu && menu !== shown) setShown(menu);
  if (!shown) return null;

  return (
    <Sheet visible={!!menu} onClose={onClose} accessibilityLabel={`Actions for ${shown.title}`}>
      <Text style={[styles.title, { color: t.text }]} numberOfLines={2}>
        {shown.title}
      </Text>
      {!!shown.subtitle && <Text style={[styles.sub, { color: t.sub }]}>{shown.subtitle}</Text>}
      <View style={[styles.group, { backgroundColor: t.dark ? t.card2 : t.bg }]}>
        {shown.actions.map((a, i) => (
          <Pressable
            key={a.label}
            onPress={() => {
              onClose();
              // let the sheet start closing before heavy state changes
              setTimeout(a.onPress, 10);
            }}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            style={({ pressed }) => [
              styles.item,
              i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line },
              pressed && { backgroundColor: t.line },
            ]}
          >
            <Text style={[styles.itemText, { color: a.destructive ? t.danger : t.text }]}>{a.label}</Text>
            <Ionicons name={a.icon} size={19} color={a.destructive ? t.danger : t.sub} />
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  sub: { fontSize: 13, marginBottom: 2 },
  group: { borderRadius: 14, overflow: 'hidden', marginTop: 12 },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, minHeight: 52 },
  itemText: { fontSize: 16 },
});

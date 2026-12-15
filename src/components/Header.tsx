import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ThemeMode, useTheme } from '../theme';
import { IconButton, ProgressRing } from './ui';

const THEME_ICON: Record<ThemeMode, keyof typeof Ionicons.glyphMap> = {
  system: 'contrast-outline',
  light: 'sunny-outline',
  dark: 'moon-outline',
};
const THEME_NEXT: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };
const THEME_NAME: Record<ThemeMode, string> = { system: 'Automatic', light: 'Light', dark: 'Dark' };

export function Header({
  kicker,
  title,
  progress,
  themeMode,
  onThemeChange,
}: {
  kicker: string;
  title: string;
  progress?: { done: number; total: number };
  themeMode: ThemeMode;
  onThemeChange: (m: ThemeMode) => void;
}) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.kicker, { color: t.sub }]} accessibilityRole="text">
          {kicker}
        </Text>
        <Text style={[styles.title, { color: t.text }]} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <IconButton
        icon={THEME_ICON[themeMode]}
        label={`Appearance: ${THEME_NAME[themeMode]}. Tap to switch to ${THEME_NAME[THEME_NEXT[themeMode]]}`}
        onPress={() => onThemeChange(THEME_NEXT[themeMode])}
        style={{ marginRight: progress ? 6 : 0, marginBottom: 6 }}
      />
      {progress && (
        <View accessible accessibilityLabel={`${progress.done} of ${progress.total} tasks done`}>
          <ProgressRing
            size={56}
            stroke={5}
            progress={progress.total ? progress.done / progress.total : 0}
            color={t.accent}
            track={t.line}
          >
            <Text style={[styles.ringNum, { color: t.text }]}>
              {progress.done}/{progress.total}
            </Text>
            <Text style={[styles.ringSub, { color: t.sub }]}>done</Text>
          </ProgressRing>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 24, paddingTop: 12 },
  kicker: { fontSize: 13, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' },
  title: { fontSize: 33, fontWeight: '800', letterSpacing: -0.8, marginTop: 2 },
  ringNum: { fontSize: 13, fontWeight: '800', lineHeight: 15 },
  ringSub: { fontSize: 10, fontWeight: '500', lineHeight: 12 },
});

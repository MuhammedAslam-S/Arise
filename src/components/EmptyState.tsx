import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../theme';

export function EmptyState({
  kind,
  title,
  message,
}: {
  kind: 'fresh' | 'done' | 'routines';
  title: string;
  message: string;
}) {
  const t = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(300)} style={styles.wrap} accessible accessibilityLabel={`${title}. ${message}`}>
      <Animated.View entering={ZoomIn.springify().damping(14)}>
        {kind === 'done' ? (
          <Svg width={150} height={150} viewBox="0 0 150 150">
            <Circle cx={75} cy={75} r={60} fill={t.accentSoft} />
            <Circle cx={75} cy={75} r={40} fill={t.accent} />
            <Path d="M58 76l11 11 23-24" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={20} cy={40} r={4} fill="#F5A524" />
            <Circle cx={130} cy={30} r={5} fill={t.danger} />
            <Circle cx={135} cy={110} r={3.5} fill={t.accent} />
            <Circle cx={16} cy={112} r={3} fill="#2FBF71" />
            <Path d="M118 62l3 -8 3 8 -3 8z" fill="#F5A524" />
            <Path d="M30 80l2 -5 2 5 -2 5z" fill={t.accent} />
          </Svg>
        ) : kind === 'routines' ? (
          <Svg width={150} height={130} viewBox="0 0 150 130">
            <Rect x={20} y={22} width={110} height={92} rx={18} fill={t.card} stroke={t.line} strokeWidth={2} />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <Rect key={i} x={32 + i * 13.5} y={48} width={10} height={10} rx={3} fill={i < 4 ? t.accent : t.line} opacity={i === 2 ? 0.55 : 1} />
            ))}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <Rect key={`b${i}`} x={32 + i * 13.5} y={62} width={10} height={10} rx={3} fill={t.line} />
            ))}
            <Rect x={32} y={86} width={60} height={8} rx={4} fill={t.line} />
            <Circle cx={124} cy={22} r={15} fill={t.accent} />
            <Path d="M117 22a7 7 0 1 0 3-5.7M117 14v4h4" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" fill="none" />
          </Svg>
        ) : (
          <Svg width={150} height={130} viewBox="0 0 150 130">
            <Rect x={25} y={20} width={100} height={96} rx={18} fill={t.card} stroke={t.line} strokeWidth={2} />
            <Circle cx={47} cy={48} r={7} fill="none" stroke={t.checkbox} strokeWidth={2.5} />
            <Rect x={62} y={44} width={46} height={8} rx={4} fill={t.line} />
            <Circle cx={47} cy={72} r={7} fill="none" stroke={t.checkbox} strokeWidth={2.5} />
            <Rect x={62} y={68} width={34} height={8} rx={4} fill={t.line} />
            <Circle cx={47} cy={96} r={7} fill={t.accent} />
            <Rect x={62} y={92} width={40} height={8} rx={4} fill={t.accentSoft} />
            <Circle cx={122} cy={18} r={15} fill={t.accent} />
            <Path d="M122 11v14M115 18h14" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
          </Svg>
        )}
      </Animated.View>
      <Text style={[styles.title, { color: t.text }]}>{title}</Text>
      <Text style={[styles.msg, { color: t.sub }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingHorizontal: 36, paddingTop: 48, paddingBottom: 24 },
  title: { fontSize: 22, fontWeight: '700', marginTop: 22, letterSpacing: -0.3, textAlign: 'center' },
  msg: { fontSize: 15, lineHeight: 22, marginTop: 8, textAlign: 'center' },
});

import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme';

interface Props {
  checked: boolean;
  onToggle: () => void;
  ringColor: string;
  label: string;
  size?: number;
}

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

/** Round checkbox with a pop + radiating burst when it gets checked. */
export function Checkbox({ checked, onToggle, ringColor, label, size = 24 }: Props) {
  const t = useTheme();
  const fill = useSharedValue(checked ? 1 : 0);
  const scale = useSharedValue(1);
  const burst = useSharedValue(0);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    fill.value = withTiming(checked ? 1 : 0, { duration: 180 });
    if (checked) {
      scale.value = withSequence(withTiming(0.8, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 320 }));
      burst.value = 0;
      burst.value = withTiming(1, { duration: 450 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked]);

  const boxStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const fillStyle = useAnimatedStyle(() => ({
    opacity: fill.value,
    transform: [{ scale: interpolate(fill.value, [0, 1], [0.4, 1]) }],
  }));
  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value === 0 || burst.value === 1 ? 0 : interpolate(burst.value, [0, 0.3, 1], [0, 1, 0]),
    transform: [{ scale: interpolate(burst.value, [0, 1], [0.6, 1.5]) }],
  }));

  return (
    <Pressable
      onPress={onToggle}
      hitSlop={12}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={styles.hit}
    >
      <Animated.View pointerEvents="none" style={[styles.burst, burstStyle]}>
        {RAYS.map((deg) => (
          <View
            key={deg}
            style={[
              styles.ray,
              { backgroundColor: t.accent, transform: [{ rotate: `${deg}deg` }, { translateY: -size * 0.95 }] },
            ]}
          />
        ))}
      </Animated.View>
      <Animated.View
        style={[
          styles.box,
          { width: size, height: size, borderRadius: size / 2, borderColor: checked ? t.accent : ringColor },
          boxStyle,
        ]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: size / 2, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' },
            fillStyle,
          ]}
        >
          <Ionicons name="checkmark" size={size * 0.62} color="#fff" />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  box: { borderWidth: 2, overflow: 'hidden' },
  burst: { position: 'absolute', width: 2, height: 2, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 2.5, height: 7, borderRadius: 2 },
});

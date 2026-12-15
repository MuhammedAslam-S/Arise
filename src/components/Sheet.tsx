import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Extra bottom padding (e.g. when keyboard is open we don't need the safe-area inset). */
  accessibilityLabel?: string;
}

/**
 * Bottom sheet built on a transparent Modal: fades the backdrop, slides the sheet,
 * lifts above the keyboard, and can be dragged down by its handle to dismiss.
 */
export function Sheet({ visible, onClose, children, accessibilityLabel }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const offset = useSharedValue(height);
  const backdrop = useSharedValue(0);
  // Mount as soon as we become visible (state adjusted during render, not in an effect).
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      offset.set(height);
      backdrop.set(withTiming(1, { duration: 200 }));
      offset.set(withSpring(0, { damping: 26, stiffness: 260, mass: 0.9 }));
    } else {
      backdrop.set(withTiming(0, { duration: 180 }));
      offset.set(
        withTiming(height, { duration: 200, easing: Easing.in(Easing.quad) }, (done) => {
          if (done) scheduleOnRN(setMounted, false);
        }),
      );
    }
  }, [visible, height, offset, backdrop]);

  const drag = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      offset.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 90 || e.velocityY > 800) {
        scheduleOnRN(onClose);
      } else {
        offset.set(withSpring(0, { damping: 26, stiffness: 260 }));
      }
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.backdrop }, backdropStyle]}>
            <Pressable
              style={{ flex: 1 }}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
            />
          </Animated.View>
          <View style={{ flex: 1 }} pointerEvents="box-none" />
          <Animated.View
            accessibilityViewIsModal
            accessibilityLabel={accessibilityLabel}
            style={[
              styles.sheet,
              { backgroundColor: theme.sheet, paddingBottom: Math.max(insets.bottom, 16) + 4, maxHeight: height - insets.top - 24 },
              sheetStyle,
            ]}
          >
            <GestureDetector gesture={drag}>
              <View style={styles.grabZone} accessibilityLabel="Drag down to close">
                <View style={[styles.grab, { backgroundColor: theme.line }]} />
              </View>
            </GestureDetector>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -6 },
    elevation: 16,
  },
  grabZone: { alignItems: 'center', paddingTop: 10, paddingBottom: 14 },
  grab: { width: 40, height: 5, borderRadius: 3 },
});

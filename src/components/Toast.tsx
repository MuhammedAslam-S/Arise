import { Ionicons } from '@expo/vector-icons';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

export interface ToastOptions {
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

interface ToastItem extends ToastOptions {
  key: number;
}

const ToastContext = createContext<(o: ToastOptions) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const keyRef = useRef(0);
  const show = useCallback((o: ToastOptions) => {
    keyRef.current += 1;
    setToast({ ...o, key: keyRef.current });
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && <ToastView key={toast.key} item={toast} onDone={() => setToast((t) => (t?.key === toast.key ? null : t))} />}
    </ToastContext.Provider>
  );
}

function ToastView({ item, onDone }: { item: ToastItem; onDone: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const duration = item.duration ?? (item.onAction ? 5000 : 1800);
  const progress = useSharedValue(1);

  useEffect(() => {
    progress.value = withTiming(0, { duration, easing: Easing.linear });
    const t = setTimeout(onDone, duration);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const barStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(180)}
      style={[styles.wrap, { bottom: insets.bottom + 100, backgroundColor: theme.toast }]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      {item.icon && <Ionicons name={item.icon} size={18} color="#fff" />}
      <Text style={styles.msg} numberOfLines={2}>
        {item.message}
      </Text>
      {item.onAction && (
        <Pressable
          onPress={() => {
            item.onAction?.();
            onDone();
          }}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={item.actionLabel ?? 'Undo'}
          style={styles.action}
        >
          <Text style={[styles.actionText, { color: theme.toastAction }]}>{item.actionLabel ?? 'Undo'}</Text>
        </Pressable>
      )}
      {item.onAction && (
        <View style={styles.track}>
          <Animated.View style={[styles.bar, { backgroundColor: theme.toastAction }, barStyle]} />
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    zIndex: 100,
  },
  msg: { color: '#fff', fontSize: 14.5, flex: 1 },
  action: { paddingHorizontal: 4, paddingVertical: 2 },
  actionText: { fontWeight: '700', fontSize: 15 },
  track: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 5,
    height: 2,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  bar: { height: 2, borderRadius: 2 },
});

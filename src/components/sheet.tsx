import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rtl, t } from '../i18n';
import { fieldFont } from '../native/scripts';
import { side } from '../native/side';
import { F, useTheme } from '../theme';
import { Icon } from './Icon';

// React Native's own Modal opens outside the app's frame in a browser, so sheets
// are handed to a host at the top of the app instead.
let sheets: { id: string; node: ReactNode }[] = [];
const listeners = new Set<() => void>();
export function showSheet(id: string, node: ReactNode | null) {
  const at = sheets.findIndex((s) => s.id === id);
  if (node === null) {
    if (at < 0) return;
    sheets = sheets.filter((s) => s.id !== id);
  } else sheets = at < 0 ? [...sheets, { id, node }] : sheets.map((s) => (s.id === id ? { id, node } : s));
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useSheets = () => useSyncExternalStore(subscribe, () => sheets, () => sheets);

/** A panel that fails is taken away, and the page under it stays. */
class Guard extends Component<{ id: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    showSheet(this.props.id, null);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function SheetHost() {
  return useSheets().map((s) => <Guard key={s.id} id={s.id}><View style={StyleSheet.absoluteFill}>{s.node}</View></Guard>);
}

/** Escape on a computer and the back button on a phone close what is on top. */
export function useBack(onClose: () => void) {
  useEffect(() => {
    if (Platform.OS === 'web') {
      const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
      window.addEventListener('keydown', key);
      return () => window.removeEventListener('keydown', key);
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [onClose]);
}

export function Panel({ onClose, title, children }: { onClose: () => void; title: string; children: ReactNode }) {
  const { c, fs } = useTheme();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const [height, setHeight] = useState(700);
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) p.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) });
  }, [p, still]);
  useBack(onClose);
  const fade = useAnimatedStyle(() => ({ opacity: p.value }));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.value) * 60 }], opacity: p.value }));
  return (
    <View style={styles.wrap} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, fade]}>
        <Pressable accessibilityLabel={t('Close')} onPress={onClose} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View accessibilityViewIsModal aria-modal role="dialog" aria-label={title} style={[styles.sheet, { backgroundColor: c.bg, maxHeight: height * 0.88, paddingBottom: insets.bottom + 16 }, slide]}>
        <View style={styles.head}>
          <Text allowFontScaling={false} accessibilityRole="header" style={{ flex: 1, fontFamily: fieldFont({ value: title }, true) ?? F.title, fontSize: fs(20), lineHeight: fs(rtl() ? 32 : 26), textAlign: side(rtl() ? 'right' : 'left'), color: c.text }}>{title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Close')} onPress={onClose} hitSlop={6} style={styles.close}>
            <Icon name="x" color={c.soft} size={22} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>{children}</ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 12 },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginBottom: 4 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginEnd: -10 },
});

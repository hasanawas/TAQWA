import { Component, createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { rtl, t } from '../i18n';
import { useFieldInSight } from '../native/keyboard';
import { fieldFont, scriptOf, wholeLetters } from '../native/scripts';
import { side } from '../native/side';
import { Room, useMenu } from '../native/size';
import { F, useTheme } from '../theme';
import { Icon } from './Icon';

// React Native's own Modal opens outside the app's frame in a browser, so sheets
// are handed to a host at the top of the app instead.
type Shown = { id: string; node: ReactNode; /** On its way out. It can no longer be touched. */ leaving?: boolean };
let sheets: Shown[] = [];
const listeners = new Set<() => void>();
const change = (next: Shown[]) => {
  sheets = next;
  listeners.forEach((l) => l());
};
/** How long a panel takes to leave. */
const LEAVE = 170;
/** Shows something above every screen, or takes it away again with `null`. `gently` gives it time to slide out. */
export function showSheet(id: string, node: ReactNode | null, gently = false) {
  const now = sheets.find((s) => s.id === id);
  if (node !== null) {
    // A keyboard that is still there from the page would lie over it.
    if (!now && Platform.OS !== 'web') Keyboard.dismiss();
    return change(now ? sheets.map((s) => (s.id === id ? { id, node } : s)) : [...sheets, { id, node }]);
  }
  if (!now || (gently && now.leaving)) return;
  if (!gently) return change(sheets.filter((s) => s.id !== id));
  const gone: Shown = { ...now, leaving: true };
  change(sheets.map((s) => (s.id === id ? gone : s)));
  // Unless it was opened again meanwhile.
  setTimeout(() => sheets.includes(gone) && change(sheets.filter((s) => s !== gone)), LEAVE);
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const useSheets = () => useSyncExternalStore(subscribe, () => sheets, () => sheets);
/** Whether something lies above the page. */
export const useCovered = () => {
  const open = () => sheets.some((s) => !s.leaving);
  return useSyncExternalStore(subscribe, open, open);
};
const Leaving = createContext(false);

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
  return useSheets().map((s) => <Guard key={s.id} id={s.id}><View style={StyleSheet.absoluteFill} pointerEvents={s.leaving ? 'none' : 'auto'}><Leaving.Provider value={!!s.leaving}>{s.node}</Leaving.Provider></View></Guard>);
}

/** Escape on a computer and the back button on a phone close what is on top. */
export function useBack(onClose: () => void) {
  useEffect(() => {
    if (Platform.OS === 'web') {
      const key = (e: KeyboardEvent) => e.key === 'Escape' && !e.isComposing && onClose();
      // Fields keep their keys to themselves, so this listens before they do.
      window.addEventListener('keydown', key, true);
      return () => window.removeEventListener('keydown', key, true);
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [onClose]);
}

/** In a browser the keyboard goes to the panel when it opens, and back to where it was afterwards. */
function useKeyboardHere() {
  const here = useRef<ViewInstance>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const before = document.activeElement as HTMLElement | null;
    const panel = here.current as unknown as HTMLElement | null;
    if (!panel?.contains(before)) panel?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  return here;
}

/** Wide screens show a panel as a window in the middle. */
const WINDOW = 520;
export function Panel({ onClose, title, children }: { onClose: () => void; title: string; children: ReactNode }) {
  const { c, fs } = useTheme();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const wide = useMenu() !== 'bottom';
  const leaving = useContext(Leaving);
  const here = useKeyboardHere();
  const scroll = useRef<ScrollViewInstance>(null);
  const inSight = useFieldInSight(scroll);
  const [{ width, height }, setSize] = useState({ width: 390, height: 700 });
  const p = useSharedValue(still ? 1 : 0);
  const pulled = useSharedValue(0);
  useEffect(() => {
    if (!still) p.set(withTiming(leaving ? 0 : 1, { duration: leaving ? LEAVE - 20 : 240, easing: leaving ? Easing.in(Easing.quad) : Easing.out(Easing.cubic) }));
  }, [p, still, leaving]);
  useBack(onClose);
  // The top of the panel can be pulled down to close it.
  const pan = usePanGesture({
    enabled: !wide,
    activeOffsetY: 8,
    failOffsetX: [-24, 24],
    onUpdate: (e) => { 'worklet'; pulled.set(Math.max(0, e.translationY)); },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 90 || e.velocityY > 800) scheduleOnRN(onClose);
      else pulled.set(withTiming(0, { duration: 160 }));
    },
  });
  const fade = useAnimatedStyle(() => ({ opacity: p.get() }));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.get()) * (wide ? 16 : 80) + pulled.get() }], opacity: p.get() }));
  const room = wide ? Math.min(WINDOW, width - 48) : width;
  return (
    // The room that a phone leaves below for its own bar may lie behind the keyboard.
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={wide ? 0 : -insets.bottom} style={[styles.wrap, { paddingTop: insets.top + (wide ? 0 : 8) }, wide && styles.middle]} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, fade]}>
        <Pressable accessibilityLabel={t('Close')} onPress={onClose} tabIndex={-1} style={[StyleSheet.absoluteFill, { cursor: 'auto' }]} />
      </Animated.View>
      <Animated.View
        ref={here} tabIndex={-1} accessibilityViewIsModal aria-modal role="dialog" aria-label={title}
        style={[styles.sheet, { backgroundColor: c.raised, borderColor: c.dark ? c.line : 'transparent', maxHeight: height * 0.88, paddingBottom: wide ? 20 : insets.bottom + 16 }, wide && [styles.window, { width: room, boxShadow: c.float }], slide]}
      >
        <GestureDetector gesture={pan} touchAction={wide ? 'auto' : 'none'}>
          <View collapsable={false}>
            {!wide && <View style={[styles.grip, { backgroundColor: c.faint }]} />}
            <View style={styles.head}>
              <Text allowFontScaling={false} accessibilityRole="header" style={[{ flex: 1, fontFamily: fieldFont({ value: title }, true) ?? F.title, fontSize: fs(20), lineHeight: fs(rtl() ? 32 : 26), textAlign: side(rtl() ? 'right' : 'left'), color: c.text }, scriptOf(title) && wholeLetters(fs(20), 1 / 3)]}>{title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('Close')} onPress={onClose} hitSlop={6} style={({ pressed }) => [styles.close, { backgroundColor: c.sunken, opacity: pressed ? 0.6 : 1 }]}>
                <Icon name="x" color={c.soft} size={18} />
              </Pressable>
            </View>
          </View>
        </GestureDetector>
        <Room.Provider value={{ width: room, height }}>
          <ScrollView ref={scroll} {...inSight} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={wide} style={styles.scroll} contentContainerStyle={styles.inside}>{children}</ScrollView>
        </Room.Provider>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  middle: { justifyContent: 'center', alignItems: 'center' },
  sheet: { flexShrink: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0, paddingHorizontal: 20, paddingTop: 8 },
  window: { borderRadius: 24, borderBottomWidth: StyleSheet.hairlineWidth, paddingTop: 14 },
  grip: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, opacity: 0.55 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, marginBottom: 6 },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  // Lines of a list light up a little wider than their words.
  scroll: { marginHorizontal: -20, flexShrink: 1 },
  inside: { paddingHorizontal: 20, paddingBottom: 8 },
});

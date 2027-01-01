// Pages that follow one another and can be swiped: the adhkar, and the steps of the guide.
import { useEffect, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { rtl } from '../i18n';
import { column } from '../native/size';
import { useApp } from '../state/store';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Press } from './ui';

/** The round arrow to the page before or after. */
export function Move({ icon, label, off, main, onPress }: { icon: 'arrow-left' | 'arrow-right'; label: string; off?: boolean; main?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press feel="push" accessibilityLabel={label} disabled={off} onPress={onPress} style={[styles.move, { backgroundColor: main ? c.primary : c.tint }]}>
      <Icon name={icon} size={22} color={main ? c.onPrimary : c.onTint} />
    </Press>
  );
}

/** One page. It can be swiped, and slides in from the side it comes from. */
export function Turning({ id, at, onTurn, children }: { id: string; at: number; onTurn: (by: number) => void; children: React.ReactNode }) {
  const still = useReducedMotion();
  const motion = useApp((s) => s.look.motion) && !still;
  const x = useSharedValue(0);
  const way = rtl() ? -1 : 1;
  const last = useRef(at);
  useEffect(() => {
    const by = Math.sign(at - last.current);
    last.current = at;
    if (!motion || !by) return void x.set(0);
    x.set(by * way * 34);
    x.set(withTiming(0, { duration: 200 }));
  }, [id, at, motion, way, x]);
  const pan = usePanGesture({
    activeOffsetX: [-20, 20],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX * 0.35);
    },
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(e.translationX) > 64 || Math.abs(e.velocityX) > 550) scheduleOnRN(onTurn, e.translationX * way < 0 ? 1 : -1);
      x.set(withTiming(0, { duration: 160 }));
    },
  });
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }], opacity: 1 - Math.min(0.75, Math.abs(x.get()) / 60) }));
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View collapsable={false} style={{ flex: 1, overflow: 'hidden' }}>
        <Animated.View style={[{ flex: 1 }, move]}>
          <ScrollView key={id} showsVerticalScrollIndicator={false} contentContainerStyle={[column, styles.page]}>{children}</ScrollView>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** On a computer: the arrow keys turn the page, and the space bar does what the big button does. */
export function useArrowKeys(turn: (by: number) => void, space?: () => void) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || document.querySelector('[role=dialog]')) return;
      if (e.key === 'ArrowRight') turn(rtl() ? -1 : 1);
      if (e.key === 'ArrowLeft') turn(rtl() ? 1 : -1);
      if (space && e.code === 'Space' && (e.target === document.body || (e.target as HTMLElement).tabIndex < 0)) {
        e.preventDefault();
        space();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [turn, space]);
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 24 },
  move: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});

// Pieces for learning by heart.
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { t } from '../i18n';
import { firmness, type Card, type Span, type Word } from '../lib/memorise.ts';
import { ayahEnd, type Ayah } from '../lib/quran.ts';
import { inText } from '../lib/recite.ts';
import { useBeat, useRecital } from '../state/recite';
import { useApp } from '../state/store';
import { useTheme } from '../theme';
import { archPath } from './Arch';
import { Arabic } from './ui';

/** The words of an ayah, each in its place. A hidden one leaves a line, and a tap brings it back. */
export function AyahWords({ x, words, span, hidden, shown, onShow, soft }: { x: Ayah; words: Word[]; span: Span; hidden: Set<number>; shown: Set<number>; onShow: (n: number) => void; soft?: boolean }) {
  const { c } = useTheme();
  const size = useApp((s) => Math.max(30, s.quran.arabicSize));
  const font = useApp((s) => (s.quran.font === 'amiri' ? ('quran' as const) : ('quranAlt' as const)));
  const light = useApp((s) => s.quran.listen.light);
  const at = useRecital()?.at;
  const beat = useBeat();
  const lit = light && beat && at?.s === x.s && at.a === x.a ? inText(x, beat.w) : [];
  const own = words.filter(({ n }) => n >= span[0] && n <= span[1]);
  return (
    <View style={[styles.words, { direction: 'rtl' }]}>
      {own.map(({ n, text }) => (
        <OneWord key={n} text={text} size={size} font={font} color={soft ? c.soft : c.text} gone={hidden.has(n) && !shown.has(n)} lit={lit.includes(n)} onShow={() => onShow(n)} />
      ))}
      {span[1] === words.length && <Arabic font={font} size={size} color={c.primary}>{ayahEnd(x.a)}</Arabic>}
    </View>
  );
}

function OneWord({ text, size, font, color, gone, lit, onShow }: { text: string; size: number; font: 'quran' | 'quranAlt'; color: string; gone: boolean; lit: boolean; onShow: () => void }) {
  const { c } = useTheme();
  const calm = useReducedMotion();
  const motion = useApp((s) => s.look.motion) && !calm;
  const p = useSharedValue(gone ? 0 : 1);
  useEffect(() => {
    p.set(motion ? withTiming(gone ? 0 : 1, { duration: gone ? 700 : 200 }) : gone ? 0 : 1);
  }, [gone, motion, p]);
  const fade = useAnimatedStyle(() => ({ opacity: p.get() }));
  const word = <Arabic font={font} size={size} color={color}>{lit ? <Text style={{ backgroundColor: `${c.gold}80` }}>{text}</Text> : text}</Arabic>;
  return (
    <Pressable disabled={!gone} onPress={onShow} accessibilityRole={gone ? 'button' : 'text'} accessibilityLabel={gone ? t('Hidden word. Show it') : undefined}>
      <Animated.View style={fade} aria-hidden={gone} importantForAccessibility={gone ? 'no-hide-descendants' : 'auto'}>{word}</Animated.View>
      {gone && <View style={[styles.line, { backgroundColor: c.primary }]} />}
    </Pressable>
  );
}

/** An ayah as a small window on the wall. The firmer it is known, the more light is in it. */
export const AyahWindow = memo(function AyahWindow({ a, card, due, next }: { a: number; card?: Card; due: boolean; next: boolean }) {
  const { c } = useTheme();
  const share = firmness(card);
  return (
    <View style={styles.window}>
      <Svg width={38} height={46} viewBox="0 0 38 46" style={StyleSheet.absoluteFill} aria-hidden>
        <Path d={archPath(34, 42, 2, 2, 4)} fill={card ? c.gold : '#FFFFFF'} fillOpacity={card ? 0.3 + 0.7 * share : 0.08} stroke={due || next ? c.gold : c.onWallSoft} strokeOpacity={due || next ? 1 : 0.4} strokeWidth={due || next ? 2 : 1} strokeDasharray={due ? '4 3' : undefined} />
      </Svg>
      <Arabic font="arabicBold" center size={15} line={1.5} color={card && share > 0.45 ? c.onGold : c.onWall} style={{ marginTop: 9 }}>{String(a)}</Arabic>
    </View>
  );
});

const styles = StyleSheet.create({
  words: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 2, alignItems: 'center' },
  line: { position: 'absolute', start: 2, end: 2, bottom: 12, height: 2, borderRadius: 1, opacity: 0.55 },
  window: { width: 38, height: 46, alignItems: 'center' },
});

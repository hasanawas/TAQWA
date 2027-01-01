// The looks of the Quran player: the window of the surah, the words as they are recited, or its name in a star.
// In each of them a small light shows how far the surah is.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { rtl } from '../i18n';
import { ayahEnd, type Ayah } from '../lib/quran.ts';
import { archTrace, khatam, type QuranDesign } from '../lib/quran-design.ts';
import { inText, wordsOf } from '../lib/recite.ts';
import { side } from '../native/side';
import { LANGUAGES, useText } from '../state/quran';
import { useBeat, useRecital, useStretch } from '../state/recite';
import { useApp } from '../state/store';
import { useTheme } from '../theme';
import { SurahName } from './SurahName';
import { SurahWindow } from './SurahWindow';
import { Arabic, Txt } from './ui';

/** The gap between the window and the line around it. */
const GAP = 9;
/** The window of the surah. A line of gold grows around it, from its left foot to its right one. */
export function WindowLook({ s, share, height }: { s: number; share: number; height: number }) {
  const { c } = useTheme();
  const pad = 7;
  const width = Math.round((height - GAP * 1.53 - 2 * pad) / 1.16);
  const [w, h] = [width + 2 * GAP, width * 1.16 + GAP * 1.53];
  const line = archTrace(w, h, pad, pad);
  const [x, y] = line.at(share);
  return (
    <View style={{ width: w + 2 * pad, height: h + 2 * pad, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: pad }} aria-hidden>
      <SurahWindow s={s} width={width} />
      <Svg width={w + 2 * pad} height={h + 2 * pad} style={[StyleSheet.absoluteFill, { direction: 'ltr' }]}>
        <Path d={line.d} fill="none" stroke={c.onWallSoft} strokeOpacity={0.28} strokeWidth={2.5} />
        {share > 0 && <Path d={line.d} fill="none" stroke={c.gold} strokeWidth={2.5} strokeDasharray={[line.long * share, line.long]} />}
        <Light x={x} y={y} />
      </Svg>
    </View>
  );
}
const Light = ({ x, y }: { x: number; y: number }) => {
  const { c } = useTheme();
  return <><Circle cx={x} cy={y} r={6} fill={c.gold} /><Circle cx={x} cy={y} r={2.6} fill={c.onWall} /></>;
};

/** The name of the surah in a star, and a ring around it that fills. */
export function StarLook({ s, share, height }: { s: number; share: number; height: number }) {
  const { c } = useTheme();
  const m = height / 2;
  const ring = m - 7;
  const around = 2 * Math.PI * ring;
  const turn = Math.min(1, share) * 2 * Math.PI;
  return (
    <View style={{ width: height, height, alignItems: 'center', justifyContent: 'center' }} aria-hidden>
      <Svg width={height} height={height} style={[StyleSheet.absoluteFill, { direction: 'ltr' }]}>
        <Path d={khatam(m, m, m - 20)} fill={c.wallRaised} stroke={c.gold} strokeWidth={1.6} strokeLinejoin="round" />
        <Path d={khatam(m, m, m - 29)} fill="none" stroke={c.gold} strokeOpacity={0.45} strokeWidth={1} strokeLinejoin="round" />
        <Circle cx={m} cy={m} r={ring} fill="none" stroke={c.onWallSoft} strokeOpacity={0.28} strokeWidth={2.5} />
        {share > 0 && <Path d={`M${m} ${m - ring}a${ring} ${ring} 0 1 1 -0.01 0`} fill="none" stroke={c.gold} strokeWidth={2.5} strokeDasharray={[around * share, around]} />}
        <Light x={m + ring * Math.sin(turn)} y={m - ring * Math.cos(turn)} />
      </Svg>
      <SurahName s={s} size={height * 0.3} most={height * 0.56} color={c.gold} />
    </View>
  );
}

/** The ayah that is recited, in large letters. The word that is heard is gold, and a long ayah moves along. */
export function WordsLook({ at, height: room }: { at: Ayah; height: number }) {
  const { c, phone } = useTheme();
  const q = useApp((s) => s.quran);
  const lang = LANGUAGES.find((l) => l.id === q.language) ?? LANGUAGES[0];
  const ar = useText('ar');
  const meaning = useText(rtl() && lang.id === 'en' ? null : lang.id);
  const now = useRecital();
  const calm = useReducedMotion();
  const motion = useApp((s) => s.look.motion) && !calm;
  const stretch = useStretch(3);
  const scroll = useRef<ScrollViewInstance>(null);
  const [tall, setTall] = useState(0);
  const text = ar?.[at.s - 1][at.a - 1] ?? '';
  const word = now ? stretch : 1;
  const size = Math.min(40, Math.max(26, q.arabicSize + 2));
  // A long ayah moves by whole lines, so that none is cut in half.
  const line = Math.round(Math.round(size * phone) * 2.15);
  const long = tall > room;
  const height = long ? Math.max(2, Math.floor(room / line)) * line : room;
  useEffect(() => {
    if (!long) return;
    const said = text.split(' ').slice(0, word - 1).join(' ').length / Math.max(1, text.length);
    scroll.current?.scrollTo({ y: Math.max(0, Math.round((tall * said - height * 0.32) / line) * line), animated: motion });
  }, [long, text, word, tall, height, line, motion]);
  const font = q.font === 'amiri' ? 'quran' : 'quranAlt';
  return (
    <ScrollView ref={scroll} nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ height, flexGrow: 0, alignSelf: 'stretch' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 10 }}>
      <View onLayout={(e) => setTall(e.nativeEvent.layout.height)}>
        <Arabic font={font} center size={size} color={now ? c.onWallSoft : c.onWall}>{now ? <Heard text={text} at={at} /> : text}{'\u00A0'}<Text style={{ color: c.gold }}>{ayahEnd(at.a)}</Text></Arabic>
      </View>
      {meaning && q.meaning ? <Txt center color={c.onWallSoft} style={lang.rtl ? { writingDirection: 'rtl', textAlign: side('right') } : undefined}>{meaning[at.s - 1][at.a - 1]}</Txt> : null}
    </ScrollView>
  );
}
function Heard({ text, at }: { text: string; at: Ayah }) {
  const { c } = useTheme();
  const w = useBeat()?.w ?? 0;
  const lit = w ? inText(at, w) : [0];
  return wordsOf(text).map(({ word, n }, i) => (
    <Text key={i} style={n ? { color: lit.includes(n) ? c.gold : n < lit[0] ? c.onWall : c.onWallSoft } : undefined}>{i ? ' ' : ''}{word}</Text>
  ));
}

/** A small picture of the player, for choosing its look. */
export function MiniPlayer({ look }: { look: QuranDesign['player'] }) {
  const { c } = useTheme();
  const bar = (width: number, color: string, height = 3) => <View style={{ width, height, borderRadius: 2, backgroundColor: color }} />;
  return (
    <View style={[styles.mini, { backgroundColor: c.wall }]}>
      <View style={{ height: 70, justifyContent: 'center', alignItems: 'center', gap: 7 }}>
        {look === 'window' ? <WindowLook s={18} share={0.42} height={68} /> : look === 'star' ? <StarLook s={18} share={0.42} height={70} /> : (
          <>
            {bar(44, c.onWall)}
            <View style={{ flexDirection: 'row-reverse', gap: 4 }}>{bar(12, c.onWall)}{bar(14, c.gold, 4)}{bar(22, `${c.onWallSoft}80`)}</View>
            {bar(50, `${c.onWallSoft}80`)}
            {bar(28, `${c.onWallSoft}80`)}
          </>
        )}
      </View>
      {bar(40, `${c.onWallSoft}66`, 2)}
      <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c.gold }} />
    </View>
  );
}

const styles = StyleSheet.create({
  mini: { width: 78, height: 122, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 7 },
});

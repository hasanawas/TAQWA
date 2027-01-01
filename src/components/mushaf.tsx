// The Quran as it looks in print: the drawn pages of the Madinah mushaf, with tajweed colors.
import { memo, useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import rosette from '../data/mushaf/rosette.json';
import { t } from '../i18n';
import { INKS, sheetOf, touchParts, type Box, type Drawn } from '../lib/mushaf.ts';
import type { Ayah } from '../lib/quran.ts';
import type { Spot } from '../lib/recite.ts';
import { useDrawn } from '../state/mushaf';
import { useBeat, useSpots, useStretch } from '../state/recite';
import { isSaved, surahName, useText } from '../state/quran';
import { patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { Btn, Choice, Press, Row, Sheet, Toggle, Txt } from './ui';

/** Room between the edge of the screen and the frame, and between the frame and the page. */
const OUT = 8;
const IN = 5;

type Heard = (Ayah & { /** Which one of the page. */ i: number }) | null;
type PageProps = { page: number; here: boolean; target: Ayah | null; /** The ayah that is being recited. */ heard: Heard; onTouch: (x: Ayah) => void };

/** The page itself: its ink, what lies under it, and the places to touch. */
function Ink({ page, here, target, heard, onTouch, drawn, wide, along }: PageProps & { drawn: Drawn; wide: number; /** What moves with the voice, where the whole page cannot be seen. */ along?: { room: number; scroll: RefObject<ScrollViewInstance | null> } }) {
  const light = useApp((s) => s.quran.listen.light);
  const spots = useSpots(heard && here ? page : null);
  const sheet = sheetOf(page, drawn.written);
  const scale = wide / sheet.w;
  return (
    <>
      {heard && spots?.[heard.i] && (
        <>
          {light && <Lit words={spots[heard.i]} drawn={drawn} sheet={sheet} scale={scale} />}
          {along && <Along words={spots[heard.i]} drawn={drawn} sheet={sheet} scale={scale} {...along} />}
        </>
      )}
      {/* In a view of its own, because a browser would draw the gold over a bare drawing. */}
      <View><Outlines drawn={drawn} sheet={sheet} wide={wide} target={!heard && here && target && target.a > 1 ? target : null} /></View>
      <Touch drawn={drawn} sheet={sheet} scale={scale} onTouch={onTouch} />
    </>
  );
}

function Missing({ again }: { again: () => void }) {
  return (
    <View style={{ padding: 28, gap: 14, marginTop: 40 }}>
      <Txt center>{t('This page is not on your device yet. Connect to the internet once to open it.')}</Txt>
      <Btn title={t('Try again')} onPress={again} />
      <Btn title={t('Read it as simple text')} kind="plain" onPress={() => patch('quran', { printed: false })} />
    </View>
  );
}
function Waiting() {
  const { c } = useTheme();
  return <ActivityIndicator color={c.primary} style={{ marginTop: 80 }} />;
}

/** Opens what the colors mean. */
function KeyBtn() {
  const { c } = useTheme();
  const tajweed = useApp((s) => s.quran.tajweed);
  const [key, setKey] = useState(false);
  if (!tajweed) return null;
  return (
    <>
      <Press onPress={() => setKey(true)} style={styles.key}><Dots /><Txt kind="small" color={c.primary} style={{ fontFamily: F.medium, flexShrink: 1 }}>{t('What the colors mean')}</Txt></Press>
      <Sheet open={key} onClose={() => setKey(false)} title={t('Tajweed colors')}><ColorKey /></Sheet>
    </>
  );
}

/** One page as wide as the screen. A small screen scrolls through it. */
export const PrintedPage = memo(function PrintedPage({ width, children, ...p }: PageProps & { width: number; children: ReactNode }) {
  const { page, here, target } = p;
  const { c } = useTheme();
  const { drawn, failed, again } = useDrawn(page);
  const [room, setRoom] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const wide = width - 2 * (OUT + IN + 1);
  if (failed) return <Missing again={again} />;
  if (!drawn) return <Waiting />;
  const sheet = sheetOf(page, drawn.written);
  const first = here && target ? drawn.parts.find((x) => x.s === target.s && x.a === target.a) : undefined;
  // A surah begins with its heading.
  const top = first && ((first.a === 1 && drawn.heads.find((h) => h.s === first.s)?.box[1]) || first.box[1]);
  const y = top ? ((top - sheet.y) * wide) / sheet.w : 0;
  // A small screen does not show the whole page, so it begins where the wanted ayah is.
  const show = () => { if (first && room) requestAnimationFrame(() => scroll.current?.scrollTo({ y: y > room * 0.6 ? y - 60 : 0, animated: false })); };
  return (
    <ScrollView ref={scroll} onLayout={(e) => setRoom(e.nativeEvent.layout.height)} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 36, width, alignSelf: 'center' }}>
      <View key={room && first ? `${first.s}:${first.a}` : ''} onLayout={show} style={[styles.outer, { borderColor: c.gold, backgroundColor: c.raised }]}>
        <Ink {...p} drawn={drawn} wide={wide} along={{ room, scroll }} />
      </View>
      <View style={styles.foot}>
        <Txt kind="small" center style={{ fontFamily: F.strong }}>{page}</Txt>
        <KeyBtn />
      </View>
      <View style={{ paddingHorizontal: 20 }}>{children}</View>
    </ScrollView>
  );
});

/** How much higher than wide a page is. */
const RATIO = 5462 / 3364;
/** The cover that looks out around the pages, the margin of the paper, and the line with the number of the page. */
const [COVER, PAPER, NUMBER] = [9, 10, 24];
/** Below the book. */
const FOOT = 60;
/** The printed mushaf as it lies open on a table, for a computer or a tablet. The odd page is on the right. */
export const OpenBook = memo(function OpenBook({ right, width, height, here, target, heard, onTouch, children }: { /** The page on the right. */ right: number; width: number; height: number; here: boolean; target: Ayah | null; heard: (Ayah & { i: number; page: number }) | null; onTouch: (x: Ayah) => void; /** Stands below the book. */ children?: ReactNode }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  const wide = Math.floor(Math.min((height - 24 - FOOT - 2 * COVER - 2 * PAPER - NUMBER) / RATIO, (width - 2 * COVER) / 2 - 2 * PAPER));
  const paper = { width: wide + 2 * PAPER, height: Math.round(wide * RATIO) + 2 * PAPER + NUMBER };
  return (
    <View style={{ alignItems: 'center', paddingTop: 24 }}>
      <View style={[styles.cover, { backgroundColor: c.wall, borderColor: c.dark ? c.line : c.wall, boxShadow: c.float }]}>
        {/* The first page stands on the right in every language. */}
        <View style={{ flexDirection: 'row', direction: 'rtl', borderRadius: 8, overflow: 'hidden' }}>
          {[right, right + 1].map((page) => (
            <View key={page} style={[paper, styles.paper, { backgroundColor: c.raised }]}>
              <Half page={page} wide={wide} here={here} target={target} heard={heard?.page === page ? heard : null} onTouch={onTouch} />
              <Txt kind="tiny" center style={{ height: NUMBER, lineHeight: NUMBER, fontFamily: F.strong }}>{page}</Txt>
            </View>
          ))}
        </View>
        {/* The paper bends down to the spine. */}
        <View pointerEvents="none" style={{ position: 'absolute', top: COVER, left: COVER + paper.width - 46, width: 92, height: paper.height, direction: 'ltr' }} aria-hidden>
          <Svg width={92} height={paper.height}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#000000" stopOpacity={0} />
                <Stop offset="0.38" stopColor="#000000" stopOpacity={c.dark ? 0.16 : 0.05} />
                <Stop offset="0.5" stopColor="#000000" stopOpacity={c.dark ? 0.42 : 0.2} />
                <Stop offset="0.62" stopColor="#000000" stopOpacity={c.dark ? 0.16 : 0.05} />
                <Stop offset="1" stopColor="#000000" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width={92} height={paper.height} fill={`url(#${id})`} />
          </Svg>
        </View>
      </View>
      <View style={styles.under}>{children}<KeyBtn /></View>
    </View>
  );
});
function Half({ wide, ...p }: PageProps & { wide: number }) {
  const { c } = useTheme();
  const { drawn, failed, again } = useDrawn(p.page);
  const high = Math.round(wide * RATIO);
  // The first two pages hold less, and stand in the middle.
  const small = p.page < 3;
  return (
    <View style={{ width: wide, height: high, alignItems: 'center', justifyContent: 'center' }}>
      {failed ? <Missing again={again} /> : !drawn ? <Waiting /> : (
        <View style={[{ padding: IN }, small && { borderWidth: 1, borderRadius: 14, borderColor: c.gold }]}><Ink {...p} drawn={drawn} wide={(small ? Math.round(wide * 0.86) : wide) - 2 * IN} /></View>
      )}
    </View>
  );
}

type SheetBox = ReturnType<typeof sheetOf>;
type Lights = { words: Spot[]; drawn: Drawn; sheet: SheetBox; scale: number };

/** The top and the bottom of each line that has words on it. */
const linesOf = (drawn: Drawn) => new Map(touchParts(drawn.parts).map(({ line, box }) => [line, [box[1], box[3]] as const]));

/** The word that is recited, on gold, and a stronger gold that runs along as far as the voice has come. It lies under the ink. */
const Lit = memo(function Lit({ words, drawn, sheet, scale }: Lights) {
  const { c } = useTheme();
  const beat = useBeat();
  const speed = useApp((s) => s.quran.listen.speed);
  const calm = useReducedMotion();
  const lines = useMemo(() => linesOf(drawn), [drawn]);
  const spot = beat ? words[beat.w - 1] : undefined;
  const line = spot && lines.get(spot.line);
  const all = spot ? spot.reach[spot.reach.length - 1] * scale : 0;
  const to = spot && beat ? spot.reach[beat.letter] * scale : 0;
  const from = spot && beat?.letter ? spot.reach[beat.letter - 1] * scale : 0;
  const over = useSharedValue(0);
  useEffect(() => {
    if (!beat) return;
    const time = Math.min(beat.left, 8) / speed;
    // The gold reaches the end of a letter when its sound ends. A pause after the word leaves it where it is.
    over.set(calm || beat.still ? to : from);
    if (!calm && !beat.still) over.set(withTiming(to, { duration: time * 1000, easing: Easing.linear }));
    return () => cancelAnimation(over);
  }, [beat, from, to, speed, calm, over]);
  const run = useAnimatedStyle(() => ({ transform: [{ translateX: all - over.get() }] }));
  if (!spot || !line) return null;
  const pad = 14 * scale;
  return (
    <View style={[StyleSheet.absoluteFill, { margin: IN, direction: 'ltr' }]} pointerEvents="none" aria-hidden>
      <View style={{ position: 'absolute', left: (spot.right - sheet.x) * scale - all - pad, top: (line[0] - sheet.y) * scale, width: all + 2 * pad, height: (line[1] - line[0]) * scale, borderRadius: 6, overflow: 'hidden', backgroundColor: `${c.gold}38` }}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, width: all + 2 * pad, backgroundColor: `${c.gold}${c.dark ? '50' : '70'}`, borderBottomWidth: 3, borderBottomColor: c.gold }, run]} />
      </View>
    </View>
  );
});

/** Moves the page along, so that the line that is recited can be seen on a small screen. */
function Along({ words, drawn, sheet, scale, room, scroll }: Lights & { room: number; scroll: RefObject<ScrollViewInstance | null> }) {
  const w = useStretch(3);
  const calm = useReducedMotion();
  const motion = useApp((s) => s.look.motion) && !calm;
  const lines = useMemo(() => linesOf(drawn), [drawn]);
  const line = lines.get(words[Math.min(w, words.length) - 1]?.line);
  const y = line ? (line[0] - sheet.y) * scale : null;
  useEffect(() => {
    if (y !== null && room) scroll.current?.scrollTo({ y: Math.max(0, y - room * 0.35), animated: motion });
  }, [y, room, scroll, motion]);
  return null;
}

const Outlines = memo(function Outlines({ drawn, sheet, wide, target }: { drawn: Drawn; sheet: SheetBox; wide: number; target: Ayah | null }) {
  const { c } = useTheme();
  const q = useApp((s) => s.quran);
  const inks = q.tajweed ? INKS[c.dark ? 'dark' : 'light'] : null;
  const color = (layer: string) => (layer === 'h' ? c.onWall : layer >= '0' && layer <= '7' ? (inks?.[+layer] ?? c.text) : c.text);
  const parts = useMemo(() => touchParts(drawn.parts), [drawn]);
  const rect = ([l, top, r, b]: Box, k: string, fill: string, opacity?: number) => <Rect key={k} x={l} y={top} width={r - l} height={b - top} rx={40} fill={fill} fillOpacity={opacity} />;
  return (
    <Svg width={wide} height={(wide * sheet.h) / sheet.w} viewBox={`${sheet.x} ${sheet.y} ${sheet.w} ${sheet.h}`} aria-hidden>
      {parts.map((p, i) => (q.mark?.s === p.s && q.mark.a === p.a ? rect(p.box, `m${i}`, c.gold, 0.42) : target && p.s === target.s && p.a === target.a ? rect(p.box, `t${i}`, c.dark ? c.wallRaised : c.tint) : isSaved(q, p) ? rect(p.box, `s${i}`, c.gold, 0.22) : null))}
      {drawn.heads.map(({ s, box }) => <Band key={s} box={box} left={drawn.written[0]} right={drawn.written[2]} />)}
      {drawn.rosettes.map((m, i) => <Path key={i} transform={`matrix(${m.join(' ')})`} d={rosette} fill={c.dark ? c.gold : c.primary} fillRule="evenodd" />)}
      {drawn.paths.map(({ layer, d }) => <Path key={layer} d={d} fill={color(layer)} />)}
    </Svg>
  );
});

/** The emerald band behind the name of a surah, with an arch at each end. */
function Band({ box, left, right }: { box: Box; left: number; right: number }) {
  const { c } = useTheme();
  const mid = (box[1] + box[3]) / 2;
  const h = 330;
  const end = (x: number, way: 1 | -1) => <Path d={`M${x} ${mid - 105}Q${x + way * 150} ${mid - 60} ${x + way * 210} ${mid}Q${x + way * 150} ${mid + 60} ${x} ${mid + 105}`} fill="none" stroke={c.gold} strokeWidth={11} />;
  return (
    <G>
      <Rect x={left} y={mid - h / 2} width={right - left} height={h} rx={70} fill={c.wall} />
      <Rect x={left + 28} y={mid - h / 2 + 28} width={right - left - 56} height={h - 56} rx={46} fill="none" stroke={c.gold} strokeWidth={8} />
      {end(left + 28, 1)}
      {end(right - 28, -1)}
    </G>
  );
}

const Touch = memo(function Touch({ drawn, sheet, scale, onTouch }: { drawn: Drawn; sheet: SheetBox; scale: number; onTouch: (x: Ayah) => void }) {
  const ar = useText('ar');
  const parts = useMemo(() => touchParts(drawn.parts), [drawn]);
  return (
    // Phones swap left and right when the app runs from right to left. The sheet is the same in both.
    <View style={[StyleSheet.absoluteFill, { margin: IN, direction: 'ltr' }]} pointerEvents="box-none">
      {parts.map(({ s, a, box }, i) => {
        // One ayah can lie on several lines. A screen reader meets it once.
        const again = parts.findIndex((p) => p.s === s && p.a === a) !== i;
        const place = { position: 'absolute' as const, left: (box[0] - sheet.x) * scale, top: (box[1] - sheet.y) * scale, width: (box[2] - box[0]) * scale, height: (box[3] - box[1]) * scale };
        return (
          <Pressable
            key={i}
            onPress={() => onTouch({ s, a })}
            style={place}
            {...(again
              ? { accessible: false, focusable: false, tabIndex: -1 as const, 'aria-hidden': true, importantForAccessibility: 'no' as const }
              : { accessibilityRole: 'button' as const, accessibilityLabel: t('Ayah {ref}. {text}', { ref: `${s}:${a}`, text: ar?.[s - 1][a - 1] ?? surahName(s) }) })}
          />
        );
      })}
    </View>
  );
});

function Dots() {
  const { c } = useTheme();
  const inks = INKS[c.dark ? 'dark' : 'light'];
  return <View style={{ flexDirection: 'row', gap: 3 }} aria-hidden>{[1, 3, 5, 7].map((i) => <View key={i} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: inks[i] }} />)}</View>;
}

/** What each color asks of the reader, in the order of the layers. */
const RULES = () => [
  [t('Necessary madd'), t('Stretch the sound for 6 counts.')],
  [t('Obligatory madd'), t('Stretch the sound for 4 or 5 counts.')],
  [t('Permissible madd'), t('Stretch for 2, 4 or 6 counts when you stop at the end of the ayah.')],
  [t('Natural madd, written small'), t('Stretch for 2 counts. The letter is small or not written in full, but it is read.')],
  [t('Idgham and silent letters'), t('Do not sound this letter. It is silent, or it goes over into the next one.')],
  [t('Ghunnah and ikhfa'), t('Let the sound ring through the nose for 2 counts.')],
  [t('Heavy ra'), t('Say this ra with a full, deep sound.')],
  [t('Qalqalah'), t('Let the letter bounce lightly when it has no vowel.')],
];

function ColorKey() {
  const { c } = useTheme();
  const inks = INKS[c.dark ? 'dark' : 'light'];
  return (
    <View style={{ gap: 14 }}>
      {RULES().map(([name, what], i) => (
        <View key={name} style={{ flexDirection: 'row', gap: 12 }} accessible accessibilityLabel={`${name}. ${what}`}>
          <View style={{ width: 22, height: 22, borderRadius: 11, marginTop: 2, backgroundColor: inks[i] }} />
          <View style={{ flex: 1 }}>
            <Txt kind="strong" color={inks[i]}>{name}</Txt>
            <Txt kind="small">{what}</Txt>
          </View>
        </View>
      ))}
      <Txt kind="tiny">{t('A count is about as long as opening or closing a finger. The colors help you remember. Tajweed itself is best learned by listening to a teacher.')}</Txt>
    </View>
  );
}

/** The choice between simple text and the printed page. */
export function PageStyle() {
  const printed = useApp((s) => s.quran.printed);
  const tajweed = useApp((s) => s.quran.tajweed);
  const [key, setKey] = useState(false);
  return (
    <View style={{ marginBottom: 8 }}>
      <Choice label={t('Page style')} options={[{ id: 'text', label: t('Simple text') }, { id: 'print', label: t('Printed mushaf') }]} value={printed ? 'print' : 'text'} onChange={(id) => patch('quran', { printed: id === 'print' })} />
      <Txt kind="small" style={{ marginTop: 8, marginBottom: 4 }}>{printed ? t('The pages of the Madinah mushaf, line by line as in print.') : t('Text you can make larger, with its meaning if you like.')}</Txt>
      {printed && (
        <>
          <Row title={t('Tajweed colors')} hint={t('Colors that show how to recite')} right={<Toggle label={t('Tajweed colors')} on={tajweed} onChange={(on) => patch('quran', { tajweed: on })} />} />
          {tajweed && <Row title={t('What the colors mean')} onPress={() => setKey(!key)} arrow={!key} />}
          {tajweed && key && <View style={{ paddingBottom: 14 }}><ColorKey /></View>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { marginHorizontal: OUT, marginTop: 8, padding: IN, borderWidth: 1, borderRadius: 14 },
  foot: { alignItems: 'center', gap: 2, marginTop: 8 },
  cover: { padding: COVER, borderRadius: 16, borderWidth: 1 },
  paper: { padding: PAPER, paddingBottom: 0, overflow: 'hidden' },
  under: { minHeight: FOOT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12 },
});

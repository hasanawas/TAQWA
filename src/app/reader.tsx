import { useAwake } from '../native/awake';
import { side } from '../native/side';
import { useSize } from '../native/size';
import { useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '../components/Icon';
import { AyahActions, QuranText, SurahHead } from '../components/quran';
import { MarkSheet, Ribbon, RibbonBtn } from '../components/mark';
import { PrintedPage } from '../components/mushaf';
import { RecitalBar } from '../components/recital';
import { StatusInk } from '../components/StatusInk';
import { WithKnown } from '../components/words';
import { Arabic, Btn, Field, goBack, IconBtn, Press, Progress, Sheet, Txt } from '../components/ui';
import { rtl, t } from '../i18n';
import { ayahEnd, PAGES, readRef, type Ayah } from '../lib/quran.ts';
import { inText, wordsOf } from '../lib/recite.ts';
import { todayKey } from '../state/clock';
import { counts, isSaved, juzAt, keepPlace, LANGUAGES, markPage, moveMark, pageAt, partsAt, refText, surahName, surahs, useText } from '../state/quran';
import { getReady, recite, useBeat, useRecital, useStretch } from '../state/recite';
import { useApp } from '../state/store';
import { F, useTheme } from '../theme';

const valid = (s: number, a: number): Ayah => {
  const surah = s >= 1 && s <= 114 ? Math.floor(s) : 1;
  return { s: surah, a: a >= 1 && a <= counts[surah - 1] ? Math.floor(a) : 1 };
};

export default function Reader() {
  const { s, a } = useLocalSearchParams<{ s?: string; a?: string }>();
  // A link can ask for another surah while the reader is open.
  return <Pages key={`${s}:${a}`} start={valid(Number(s), Number(a))} />;
}

/** The Quran, one page of the Madinah mushaf at a time. Pages turn to the right, as in a printed copy. */
function Pages({ start }: { start: Ayah }) {
  useAwake();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(useSize().width);
  const printed = useApp((s) => s.quran.printed);
  const [page, setPage] = useState(() => pageAt(start));
  const [target, setTarget] = useState<Ayah | null>(start.a > 1 ? start : null);
  const [touched, setTouched] = useState<Ayah | null>(null);
  const [panel, setPanel] = useState<'text' | 'go' | 'mark' | null>(null);
  const opened = useRef(0);
  const swiped = useRef(0);
  const first = partsAt(page)[0];
  // Where a new bookmark goes: what the person opened, if it is on this page, or else the top of the page.
  const aim = [target, start].find((x) => x && pageAt(x) === page) ?? { s: first.s, a: first.from };

  const recital = useRecital();
  const recitalPage = recital?.page;
  const [heardOn, setHeardOn] = useState(recitalPage);
  // The page turns with the recitation, unless someone is reading elsewhere meanwhile.
  if (recitalPage !== heardOn) {
    setHeardOn(recitalPage);
    if (recitalPage && page === heardOn) setPage(recitalPage);
  }
  // Only a change of the ayah may draw the page again, not every breath of the player.
  const heardAyah = recital ? `${recital.at.s}:${recital.at.a}:${recital.i}` : '';
  const heard = useMemo(() => { const [s, a, i] = heardAyah.split(':').map(Number); return heardAyah ? { s, a, i } : null; }, [heardAyah]);
  useEffect(() => getReady(), []);

  // The place is kept once someone stays on a page, not while they leaf through.
  useEffect(() => {
    opened.current = Date.now();
    const at = target && pageAt(target) === page ? target : { s: first.s, a: first.from };
    const id = setTimeout(() => keepPlace(at), 4000);
    return () => clearTimeout(id);
  }, [page, target, first.s, first.from]);

  const turn = useCallback((by: number, read = false) => {
    // Reaching the button at the end means the page was read. A quick swipe does not.
    if (by > 0 && (read || Date.now() - opened.current > 20_000)) { markPage(page); moveMark(page); }
    setTarget(null);
    setPage((p) => Math.min(PAGES, Math.max(1, p + by)));
  }, [page]);
  const next = useCallback(() => turn(1, true), [turn]);
  const swipe = useCallback((by: number) => { swiped.current = Date.now(); turn(by); }, [turn]);
  // In a browser, letting go after a swipe with the mouse also counts as a click.
  const touch = useCallback((x: Ayah) => { if (Date.now() - swiped.current > 400) setTouched(x); }, []);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || document.querySelector('[role=dialog]')) return;
      if (e.key === 'ArrowLeft') turn(1);
      if (e.key === 'ArrowRight') turn(-1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [turn]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusInk />
      <View style={[styles.bar, { paddingTop: insets.top + 6, borderBottomColor: c.line }]}>
        <IconBtn icon="arrow-left" label={t('Back')} onPress={goBack} />
        <Press onPress={() => setPanel('go')} accessibilityLabel={t('{surah}, page {p}. Go to another page', { surah: surahName(first.s), p: page })} style={{ flex: 1, paddingVertical: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Txt kind="strong" numberOfLines={1} size={18} most={1.3} style={{ fontFamily: F.title, flexShrink: 1 }}>{surahName(first.s)}</Txt>
            <Icon name="caret-down" size={14} color={c.soft} />
          </View>
          <Txt kind="tiny">{t('Page {p} · Juz {j}', { p: page, j: juzAt({ s: first.s, a: first.from }) })}</Txt>
        </Press>
        {!recital && <IconBtn icon="play" label={t('Listen to this page')} onPress={() => recite(aim)} />}
        <RibbonBtn page={page} onPress={() => setPanel('mark')} />
        <IconBtn icon="text-aa" label={t('Text and language')} onPress={() => setPanel('text')} />
      </View>
      <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Pager page={page} width={width} onTurn={swipe}>
          {(p) => (printed
            ? <PrintedPage page={p} width={width} here={p === page} target={target} heard={recitalPage === p ? heard : null} onTouch={touch}><PageEnd page={p} onNext={next} /></PrintedPage>
            : <PageView page={p} here={p === page} target={target} heard={recitalPage === p ? heard : null} onTouch={touch} onNext={next} />)}
        </Pager>
      </View>
      <RecitalBar low onOpen={() => { if (recital) setPage(recital.page); }} />
      <Sheet open={!!touched} onClose={() => setTouched(null)} title={touched ? refText(touched) : ''}>{touched && <AyahActions x={touched} onDone={() => setTouched(null)} />}</Sheet>
      <Sheet open={panel === 'text'} onClose={() => setPanel(null)} title={t('Text and language')}><QuranText /></Sheet>
      <Sheet open={panel === 'mark'} onClose={() => setPanel(null)} title={t('Bookmark')}>
        <MarkSheet page={page} first={aim} onDone={() => setPanel(null)} onGo={(x) => { setTarget(x); setPage(pageAt(x)); setPanel(null); }} />
      </Sheet>
      <Sheet open={panel === 'go'} onClose={() => setPanel(null)} title={t('Go to')}>
        <GoTo onGo={(x, p) => { setTarget(x); setPage(p); setPanel(null); }} />
      </Sheet>
    </View>
  );
}

function GoTo({ onGo }: { onGo: (x: Ayah | null, page: number) => void }) {
  const [text, setText] = useState('');
  const ref = readRef(text, counts);
  const page = /^\s*\d{1,3}\s*$/.test(text) && +text >= 1 && +text <= PAGES ? +text : null;
  const go = () => {
    if (ref) onGo(ref, pageAt(ref));
    else if (page) onGo(null, page);
  };
  return (
    <View style={{ gap: 14 }}>
      <Field label={t('A page, or a surah and ayah')} placeholder={t('45 or 2:255')} value={text} onChangeText={setText} autoFocus inputMode={Platform.OS === 'web' ? 'text' : undefined} keyboardType="numbers-and-punctuation" onSubmitEditing={go} hint={ref ? refText(ref) : page ? t('Page {p}, {surah}', { p: page, surah: surahs[partsAt(page)[0].s - 1].en }) : t('Pages go from 1 to 604')} />
      <Btn title={t('Go')} disabled={!ref && !page} onPress={go} />
    </View>
  );
}

/** Keeps the page and its neighbours side by side. The next page waits on the left. */
function Pager({ page, width, onTurn, children }: { page: number; width: number; onTurn: (by: number) => void; children: (page: number) => React.ReactNode }) {
  const still = useReducedMotion();
  const motion = useApp((s) => s.look.motion) && !still;
  const x = useSharedValue(page * width);
  const at = useSharedValue(page);
  const last = useRef({ page, width });
  useEffect(() => {
    const near = Math.abs(last.current.page - page) === 1 && last.current.width === width;
    last.current = { page, width };
    at.set(page);
    x.set(motion && near ? withTiming(page * width, { duration: 220 }) : page * width);
  }, [page, width, motion, at, x]);
  const pan = usePanGesture({
    activeOffsetX: [-18, 18],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      'worklet';
      const edge = (e.translationX < 0 && at.get() === 1) || (e.translationX > 0 && at.get() === PAGES);
      x.set(at.get() * width + e.translationX * (edge ? 0.25 : 1));
    },
    onDeactivate: (e) => {
      'worklet';
      const far = Math.abs(e.translationX) > width * 0.22 || Math.abs(e.velocityX) > 550;
      const by = !far ? 0 : e.translationX > 0 ? 1 : -1;
      if (by && at.get() + by >= 1 && at.get() + by <= PAGES) scheduleOnRN(onTurn, by);
      else x.set(withTiming(at.get() * width, { duration: 180 }));
    },
  });
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View collapsable={false} style={{ flex: 1 }}>
        {[page - 1, page, page + 1].filter((p) => p >= 1 && p <= PAGES).map((p) => (
          <Leaf key={p} at={p} x={x} width={width} here={p === page}>{children(p)}</Leaf>
        ))}
      </View>
    </GestureDetector>
  );
}

/** Each page moves by itself, because a phone only passes touches to what lies inside its parent. */
function Leaf({ at, x, width, here, children }: { at: number; x: SharedValue<number>; width: number; here: boolean; children: React.ReactNode }) {
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() - at * width }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, move]} aria-hidden={!here} importantForAccessibility={here ? 'auto' : 'no-hide-descendants'}>
      {children}
    </Animated.View>
  );
}

/** An ayah whose words light up one after the other. Only this part is drawn again when the voice goes on. */
function Spoken({ text, at }: { text: string; at: Ayah }) {
  const { c } = useTheme();
  const w = useBeat()?.w;
  const lit = w ? inText(at, w) : [];
  return wordsOf(text).map(({ word, n }, i) => (
    <Text key={i}>{i ? ' ' : ''}{lit.includes(n) ? <Text style={{ backgroundColor: `${c.gold}80` }}>{word}</Text> : word}</Text>
  ));
}

type Place = { s: number; a?: number };
type Spot = { y: number; height: number };
/** Tells where on the page a surah or an ayah stands. */
function Placed({ s, a, show = false, onPlace, children }: Place & { show?: boolean; onPlace: (place: Place, spot: Spot, show: boolean) => void; children: React.ReactNode }) {
  return <View onLayout={(e) => onPlace({ s, a }, e.nativeEvent.layout, show)}>{children}</View>;
}

const PageView = memo(function PageView({ page, here, target, heard, onTouch, onNext }: { page: number; here: boolean; target: Ayah | null; /** The ayah that is being recited. */ heard: Ayah | null; onTouch: (x: Ayah) => void; onNext: () => void }) {
  const { c, fs } = useTheme();
  const q = useApp((s) => s.quran);
  const lang = LANGUAGES.find((l) => l.id === q.language) ?? LANGUAGES[0];
  const ar = useText('ar', true);
  const meaning = useText(q.meaning ? lang.id : null, true);
  const latin = useText(q.transliteration ? 'transliteration' : null, true);
  const scroll = useRef<ScrollViewInstance>(null);
  const places = useRef({ surahs: {} as Record<number, Spot>, ayahs: {} as Record<string, Spot>, room: 0 });
  const calm = useReducedMotion();
  const motion = useApp((s) => s.look.motion) && !calm;
  const flowing = q.arabic && !q.meaning && !q.transliteration;
  const lights = useApp((s) => s.words.light && Object.keys(s.words.known).length > 0);
  const stretch = useStretch(6);
  const word = heard ? stretch : 1;
  const keep = useCallback((place: Place, spot: Spot, show: boolean) => {
    if (place.a === undefined) places.current.surahs[place.s] = spot;
    else places.current.ayahs[`${place.s}:${place.a}`] = spot;
    if (show) requestAnimationFrame(() => scroll.current?.scrollTo({ y: Math.max(0, spot.y - 12), animated: false }));
  }, []);
  // The page follows the recitation, so that the words stand in the upper part of the screen.
  useEffect(() => {
    if (!here || !heard || !ar) return;
    const { surahs: blocks, ayahs, room } = places.current;
    const block = blocks[heard.s];
    if (!block) return;
    // A long text has no place for each word, but its letters tell about where it stands.
    const size = (text: string) => text.length + 3;
    const own = ar[heard.s - 1][heard.a - 1];
    const said = own.split(' ').slice(0, word - 1).join(' ').length;
    let y;
    if (flowing) {
      const { from, to } = partsAt(page).find((x) => x.s === heard.s)!;
      const letters = (a: number, b: number) => ar[heard.s - 1].slice(a - 1, b - 1).reduce((sum, v) => sum + size(v), 0);
      y = block.y + (block.height * (letters(from, heard.a) + said)) / letters(from, to + 1) - room * 0.3;
    } else {
      const ayah = ayahs[`${heard.s}:${heard.a}`];
      if (!ayah) return;
      const past = (ayah.height * said) / size(own) * (q.meaning || q.transliteration ? 0.6 : 1);
      y = block.y + ayah.y + Math.max(0, past - room * 0.35) - room * 0.12;
    }
    scroll.current?.scrollTo({ y: Math.max(0, y), animated: motion });
  }, [here, heard, ar, flowing, page, motion, word, q.meaning, q.transliteration]);
  if (!ar || (q.meaning && !meaning) || (q.transliteration && !latin)) return <ActivityIndicator color={c.primary} style={{ marginTop: 80 }} />;
  const font = q.font === 'amiri' ? ('quran' as const) : ('quranAlt' as const);
  const marked = (s: number, a: number) => q.mark?.s === s && q.mark.a === a;
  const isHeard = (s: number, a: number) => heard?.s === s && heard.a === a;
  const isTarget = (s: number, a: number) => isHeard(s, a) || (!heard && here && !!target && target.s === s && target.a === a);
  const written = (s: number, a: number) => {
    const text = `${ar[s - 1][a - 1]}\u00A0${ayahEnd(a)}`;
    return isHeard(s, a) && here && q.listen.light ? <Spoken text={text} at={{ s, a }} /> : lights ? <WithKnown text={text} /> : text;
  };
  return (
    <ScrollView ref={scroll} onLayout={(e) => { places.current.room = e.nativeEvent.layout.height; }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}>
      {partsAt(page).map(({ s, from, to }) => {
        const list = Array.from({ length: to - from + 1 }, (_, i) => from + i);
        return (
          <Placed key={s} s={s} onPlace={keep}>
            {from === 1 && <SurahHead s={s} basmalah={ar[0][0]} size={Math.round(q.arabicSize * 0.9)} font={font} />}
            {flowing ? (
              <Arabic font={font} size={q.arabicSize} style={{ textAlign: 'justify', marginTop: from === 1 ? 0 : 14 }}>
                {list.map((a) => (
                  <Text key={a} onPress={() => onTouch({ s, a })} style={marked(s, a) ? { backgroundColor: `${c.gold}66` } : isTarget(s, a) ? { backgroundColor: c.tint } : isSaved(q, { s, a }) ? { color: c.primary } : undefined}>
                    {written(s, a)}{' '}
                  </Text>
                ))}
              </Arabic>
            ) : (
              list.map((a, i) => (
                <Placed key={a} s={s} a={a} show={!heard && isTarget(s, a)} onPlace={keep}>
                  <Press onPress={() => onTouch({ s, a })} accessibilityLabel={t('Ayah {ref}. {text}', { ref: `${s}:${a}`, text: meaning?.[s - 1][a - 1] ?? '' })} style={[styles.ayah, { borderTopColor: c.line, borderTopWidth: i ? StyleSheet.hairlineWidth : 0 }, isTarget(s, a) && { backgroundColor: c.tint }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Txt kind="tiny" color={c.primary} style={{ fontFamily: F.strong }}>{`${s}:${a}`}</Txt>
                      {marked(s, a) && <Ribbon on height={20} color={c.gold} line={c.primary} />}
                      {isSaved(q, { s, a }) && <Icon name="bookmark-simple" size={14} color={c.primary} filled />}
                    </View>
                    {q.arabic && <Arabic font={font} size={q.arabicSize}>{written(s, a)}</Arabic>}
                    {latin && <Txt size={fs(q.meaningSize)} color={c.soft}>{latin[s - 1][a - 1]}</Txt>}
                    {meaning && <Txt size={q.meaningSize} style={lang.rtl ? { writingDirection: 'rtl', textAlign: side('right'), lineHeight: fs(q.meaningSize) * 1.8 } : undefined}>{meaning[s - 1][a - 1]}</Txt>}
                  </Press>
                </Placed>
              ))
            )}
          </Placed>
        );
      })}
      <PageEnd page={page} onNext={onNext} />
    </ScrollView>
  );
});

/** Under each page: how much is read today, and the way on. */
function PageEnd({ page, onNext }: { page: number; onNext: () => void }) {
  const plan = useApp((s) => s.quran.plan);
  const done = useApp((s) => s.quran.pages[todayKey(s.place)]?.length ?? 0);
  return (
    <View style={{ marginTop: 26, gap: 12 }}>
      {plan ? (
        <View style={{ gap: 6 }}>
          <Progress value={done / plan.pages} />
          <Txt kind="small" center>{done >= plan.pages ? t("Today's reading is done") : t('{done} of {all} pages today', { done, all: plan.pages })}</Txt>
        </View>
      ) : null}
      {page < PAGES ? <Btn title={t('Next page')} kind="soft" icon={rtl() ? 'arrow-right' : 'arrow-left'} onPress={onNext} /> : <Btn title={t('You reached the last page')} kind="soft" icon="check" onPress={() => { markPage(page); moveMark(page); goBack(); }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  ayah: { gap: 8, paddingVertical: 14, marginHorizontal: -20, paddingHorizontal: 20 },
});

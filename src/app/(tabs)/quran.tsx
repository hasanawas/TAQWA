import { router } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Wall } from '../../components/Lattice';
import { Ribbon } from '../../components/mark';
import { QuranText } from '../../components/quran';
import { Numbered, NumberDesigns, PlayerDesigns } from '../../components/quran-design';
import { PlayBtn, VoicePick } from '../../components/recital';
import { Icon, type IconName } from '../../components/Icon';
import { SurahPicks } from '../../components/goto';
import { SurahName } from '../../components/SurahName';
import { SurahWindow } from '../../components/SurahWindow';
import { Arabic, Aside, Box, Btn, Chip, Choice, Divider, IconBtn, Page, partOf, Press, Progress, Row, Search, Section, Sheet, Stepper, Tile, Tiles, Txt } from '../../components/ui';
import { count, rtl, t } from '../../i18n';
import { fold } from '../../lib/cities.ts';
import { isArabic, PAGES, planState, readRef, skeleton, type Ayah } from '../../lib/quran.ts';
import { oftenNow } from '../../lib/quran-design.ts';
import { weekday } from '../../lib/time.ts';
import { column, useSize } from '../../native/size';
import { FRIDAY, todayKey, useNow } from '../../state/clock';
import { dueAyahs } from '../../state/memorise';
import { counts, juzStart, LANGUAGES, loadText, meantBy, pageAt, refText, type Surah, surahName, surahs, toggleSaved, whereToRead } from '../../state/quran';
import { getReady, recite, useRecital, voiceOf } from '../../state/recite';
import { patch, useApp } from '../../state/store';
import { useTheme } from '../../theme';

type Mode = 'read' | 'listen';
type Tab = 'surah' | 'juz' | 'saved' | 'liked';
type Item = { key: string; at: Ayah; number?: number; title: string; hint?: string; /** The name beside it, of this surah. */ named?: number; ar?: string; saved?: boolean };
const open = (x: Ayah) => router.push(`/reader?s=${x.s}&a=${x.a}`);
/** Plays from there and shows the player. */
const play = (x: Ayah) => { recite(x); router.push('/player'); };

const surahItem = (s: Surah): Item => ({ key: `s${s.n}`, at: { s: s.n, a: 1 }, number: s.n, title: t(s.en), hint: [rtl() ? '' : meantBy(s), count(s.count, '{n} ayah', '{n} ayahs')].filter(Boolean).join('\u00a0· '), named: s.n });

export default function QuranTab() {
  const { c, fs } = useTheme();
  const q = useApp((s) => s.quran);
  const [mode, setMode] = useState<Mode>('read');
  const [tab, setTab] = useState<Tab>('surah');
  const [options, setOptions] = useState(false);
  const [words, setWords] = useState('');
  const query = useDeferredValue(words);
  const searching = !!words.trim();
  const listening = mode === 'listen';
  const found = useFound(searching ? query : '', q.language);
  const items = useMemo((): Item[] => {
    if (tab === 'juz') return Array.from({ length: 30 }, (_, i) => { const at = juzStart(i + 1); return { key: `j${i}`, at, number: i + 1, title: t('Juz {n}', { n: i + 1 }), hint: t('From {ref}, page {p}', { ref: refText(at), p: pageAt(at) }), named: at.s }; });
    if (tab === 'liked') return surahs.filter((s) => q.liked.includes(s.n)).map(surahItem);
    if (tab === 'saved') {
      const here = pageAt(whereToRead(q));
      return [
        ...q.recent.filter((r) => r.page !== here).map((r) => ({ key: `r${r.page}`, at: r, title: refText(r), hint: t('Also being read, page {p}', { p: r.page }), named: r.s })),
        ...q.bookmarks.map((b) => ({ key: `b${b.s}:${b.a}`, at: b, title: refText(b), hint: t('Page {p}', { p: pageAt(b) }), named: b.s, saved: true })),
      ];
    }
    return surahs.map(surahItem);
  }, [tab, q]);
  const list = searching ? found : items;
  // Two beside each other, or one under the other with large letters.
  const room = useSize().width - 40;
  const least = room < 2 * fs(140) ? room : room / 2 - 6;
  const choose = (next: Mode) => { setMode(next); setTab('surah'); if (next === 'listen') getReady(); };
  return (
    <Page root title={t('Quran')} right={<IconBtn icon="sliders-horizontal" label={t('Reading options')} onPress={() => setOptions(true)} style={{ marginEnd: -10 }} />} list={
      <FlatList
        data={list}
        keyExtractor={(i) => i.key}
        renderItem={({ item, index }) => <Line item={item} words={searching ? query : ''} part={partOf(index, list.length)} first={!index} onPress={listening ? play : open} listening={listening} />}
        initialNumToRender={12}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[column, { paddingHorizontal: 20, paddingBottom: 32 }]}
        // Not a component of its own, so that the search field keeps the keyboard.
        ListHeaderComponent={
          <View style={{ paddingBottom: 14 }}>
            <Choice label={t('Read or listen')} options={[{ id: 'read', label: t('Read') }, { id: 'listen', label: t('Listen') }]} value={mode} onChange={choose} />
            <View style={{ marginTop: 12 }}><Search value={words} onChange={setWords} placeholder={t('Surah, 2:255, or a word')} /></View>
            {!searching && (
              <>
                <View style={{ marginTop: 16, gap: 10 }}>
                  {listening ? <ContinueListening /> : <Continue />}
                  {!listening && <Tiles least={least}>{[<DailyReading key="daily" />, <ByHeart key="heart" />]}</Tiles>}
                </View>
                <Often listening={listening} />
                <View style={styles.tabs}>
                  <Chip label={t('Surahs')} on={tab === 'surah'} onPress={() => setTab('surah')} />
                  {!listening && <Chip label={t('Juz')} on={tab === 'juz'} onPress={() => setTab('juz')} />}
                  {!listening && <Chip label={t('Saved')} icon="bookmark-simple" on={tab === 'saved'} onPress={() => setTab('saved')} />}
                  {listening && <Chip label={t('Favourites')} icon="heart" on={tab === 'liked'} onPress={() => setTab('liked')} />}
                </View>
              </>
            )}
          </View>
        }
        ListEmptyComponent={<Txt kind="small" style={{ paddingVertical: 18 }}>{searching ? (query.trim().length < 2 ? t('Try “kahf”, “36”, “2:255”, “patience” or a word in Arabic.') : t('Nothing found. Try another word.')) : listening ? t('Tap the heart in the player to keep a surah here.') : t('Tap an ayah while reading to save it here.')}</Txt>}
        ListFooterComponent={
          <Sheet open={options} onClose={() => setOptions(false)} title={t('Reading options')}>
            <QuranText />
            <Section title={t('Number of a surah')}><NumberDesigns /></Section>
            <Section title={t('Look of the player')}><PlayerDesigns /></Section>
          </Sheet>
        }
        style={{ backgroundColor: c.bg }}
      />
    } />
  );
}

function Line({ item, words, part, first, onPress, listening }: { item: Item; words: string; part: ReturnType<typeof partOf>; first: boolean; onPress: (x: Ayah) => void; listening: boolean }) {
  const { c, scale } = useTheme();
  const text = item.key[0] === 'f';
  const playing = useRecital()?.at.s === item.at.s && listening;
  // The name in Arabic gives way where the room is small.
  const room = useSize().width / scale - (listening ? 34 : 0) > 330;
  return (
    <Box part={part}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Press feel="row" onPress={() => (playing ? router.push('/player') : onPress(item.at))} accessibilityLabel={listening ? t(playing ? 'Playing now: {name}' : 'Play {name}', { name: item.title }) : undefined} style={styles.line}>
          {item.number ? <Numbered n={item.number} /> : null}
          <View style={{ flex: 1, gap: 1 }}>
            <Txt kind="strong">{item.title}</Txt>
            {item.hint ? (text ? <Txt kind="small" numberOfLines={3}>{around(item.hint, words)}</Txt> : <Txt kind="small">{playing ? t('Playing now') : item.hint}</Txt>) : null}
            {text && item.ar ? <Arabic font="quran" size={20} numberOfLines={2}>{item.ar}</Arabic> : null}
          </View>
          {item.named && !rtl() && room ? <SurahName s={item.named} size={32} most={86} color={c.primary} /> : null}
          {listening && <Icon name={playing ? 'speaker-high' : 'play'} size={20} color={c.primary} filled={!playing} />}
        </Press>
        {item.saved ? <IconBtn icon="x" size={18} color={c.soft} label={t('Remove {name}', { name: item.title })} onPress={() => toggleSaved(item.at)} style={{ marginEnd: 4 }} /> : null}
        {!first && <Divider start={item.number ? 66 : 16} />}
      </View>
    </Box>
  );
}

/** A surah on the green wall: its window, its name, and how far the person is in it. */
function OnWall({ at, label, page, right, onPress, ribbon }: { at: Ayah; label: string; page?: boolean; right?: React.ReactNode; onPress: () => void; ribbon?: boolean }) {
  const { c, scale } = useTheme();
  const { width } = useSize();
  const surah = surahs[at.s - 1];
  const narrow = width / scale < 350;
  const picture = narrow ? 64 : 88;
  const body = (
    <>
      <SurahWindow s={at.s} width={picture} edge />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt kind="small" color={c.onWallSoft} style={ribbon && { marginEnd: 16 }}>{label}</Txt>
        <SurahName s={at.s} size={46} most={width - 40 - 40 - picture - 16 - (right ? 68 : ribbon ? 18 : 0)} color={c.gold} />
        {!rtl() && <Txt kind="heading" color={c.onWall}>{t(surah.en)}</Txt>}
        <Txt kind="small" color={c.onWallSoft}>{`${t('Ayah {a} of {all}', { a: at.a, all: surah.count })}${page ? ` · ${t('Page {p}', { p: pageAt(at) })}` : ''}`}</Txt>
      </View>
    </>
  );
  return (
    // With a button beside it, only the words and the picture can be touched.
    <Wall height={190} onPress={right ? undefined : onPress} style={{ gap: 16 }}>
      <View style={styles.wallRow}>
        {right ? <Press onPress={onPress} style={styles.wallBody}>{body}</Press> : <View style={styles.wallBody}>{body}</View>}
        {right}
      </View>
      <View aria-hidden importantForAccessibility="no-hide-descendants"><Progress value={at.a / surah.count} height={4} color={c.gold} track={`${c.onWallSoft}38`} /></View>
      {ribbon && <View style={styles.ribbon} pointerEvents="none"><Ribbon on height={46} color={c.gold} line={c.gold} /></View>}
    </Wall>
  );
}

function Continue() {
  const q = useApp((s) => s.quran);
  const at = whereToRead(q);
  const fresh = !q.recent.length && !q.plan && !q.mark;
  return <OnWall at={at} page ribbon={!!q.mark} label={q.mark ? t('Continue from your bookmark') : fresh ? t('Begin') : t('Continue')} onPress={() => open(at)} />;
}

/** What was heard last, and the voice. */
function ContinueListening() {
  const q = useApp((s) => s.quran);
  const now = useRecital();
  const [pick, setPick] = useState(false);
  const at = now?.at ?? q.heard ?? { s: 1, a: 1 };
  return (
    <View style={{ gap: 10 }}>
      <OnWall at={at} label={now ? t('Playing now') : q.heard ? t('Go on listening') : t('Begin')} right={<PlayBtn size={54} onPlay={() => play(at)} />} onPress={() => (now ? router.push('/player') : play(at))} />
      <Tile lead={<Round icon="headphones" />} title={t(voiceOf(q.listen.voice).name)} hint={t('Tap to hear another voice')} onPress={() => setPick(true)} />
      <Sheet open={pick} onClose={() => setPick(false)} title={t('Voice')}><VoicePick onDone={() => setPick(false)} /></Sheet>
    </View>
  );
}

/** The round picture of a tile. A ring around it shows how much is done. */
function Round({ icon, share }: { icon: IconName; share?: number }) {
  const { c } = useTheme();
  const around = 2 * Math.PI * 14.5;
  return (
    <View style={styles.round}>
      <Svg width={32} height={32} style={StyleSheet.absoluteFill} aria-hidden>
        <Circle cx={16} cy={16} r={share === undefined ? 16 : 12} fill={c.tint} />
        {share !== undefined && <Circle cx={16} cy={16} r={14.5} fill="none" stroke={c.sunken} strokeWidth={3} />}
        {share ? <Path d="M16 1.5a14.5 14.5 0 1 1 -0.01 0" fill="none" stroke={c.primary} strokeWidth={3} strokeLinecap="round" strokeDasharray={[around * Math.min(1, share), around]} /> : null}
      </Svg>
      {/* In a view of its own, because a browser would draw the circle over a bare drawing. */}
      <View><Icon name={icon} size={share === undefined ? 18 : 15} color={c.onTint} /></View>
    </View>
  );
}

function DailyReading() {
  const q = useApp((s) => s.quran);
  const key = useApp((s) => todayKey(s.place));
  const [edit, setEdit] = useState(false);
  const done = q.pages[key]?.length ?? 0;
  return (
    <>
      <Tile
        lead={<Round icon="target" share={q.plan ? done / q.plan.pages : undefined} />} title={t('Daily reading')} onPress={() => setEdit(true)}
        hint={!q.plan ? t('A few every day') : done >= q.plan.pages ? t('Done for today') : t('{done} of {all} pages', { done, all: q.plan.pages })}
      />
      <Sheet open={edit} onClose={() => setEdit(false)} title={t('Daily reading')}><PlanForm onDone={() => setEdit(false)} /></Sheet>
    </>
  );
}
function ByHeart() {
  const m = useApp((s) => s.memorise);
  const key = useApp((s) => todayKey(s.place));
  const due = useMemo(() => dueAyahs(m, key).length, [m, key]);
  return <Tile lead={<Round icon="brain" />} title={t('Learn by heart')} hint={due ? count(due, '1 ayah to review', '{n} ayahs to review') : t('Ayah by ayah')} onPress={() => router.push('/memorise')} />;
}

/** Windows of the surahs that the person wants at hand. */
function Often({ listening }: { listening: boolean }) {
  const { c, fs, scale } = useTheme();
  const often = useApp((s) => s.quran.often);
  const now = useNow();
  const [edit, setEdit] = useState(false);
  const day = now ? weekday(now.day) : -1;
  // The night belongs to the day after it, so Friday begins on Thursday evening.
  const friday = !!now && (now.ms < now.today.maghrib ? day === FRIDAY : day === FRIDAY - 1);
  const night = !!now && (now.ms >= now.today.isha || now.ms < now.today.fajr);
  // On a wide page they all stand there, in two lines if the letters are large. On a phone the row runs on beyond the edge.
  const room = useSize().width - 40;
  const wide = room > 560;
  const inLine = scale > 1.15 ? 4 : 8;
  const full = Math.round(fs(76, 1.3));
  const cell = wide ? Math.floor((room - (inLine - 1) * 12) / inLine) : full;
  const width = Math.min(full, cell);
  const windows = oftenNow(often, { friday, night }).map((s) => {
    const hint = s === 18 && friday ? t('For Friday') : s === 67 && night ? t('Before sleep') : '';
    return (
      <Press key={s} feel="push" onPress={() => (listening ? play : open)({ s, a: 1 })} accessibilityLabel={`${listening ? t('Play {name}', { name: surahName(s) }) : surahName(s)}${hint ? `, ${hint}` : ''}`} style={{ width: cell, alignItems: 'center', gap: 5 }}>
        <SurahWindow s={s} width={width} />
        <View style={{ marginHorizontal: -6 }}>
          <Txt kind="small" center color={c.text} most={1.3}>{surahName(s)}</Txt>
          {hint ? <Txt kind="tiny" center most={1.3} color={c.primary}>{hint}</Txt> : null}
        </View>
      </Press>
    );
  });
  return (
    <Section title={t('Often read')} action={<Aside title={t('Choose')} label={t('Choose the surahs here')} onPress={() => setEdit(true)} />}>
      {!often.length ? <Txt kind="small">{t('Choose the surahs you want at hand.')}</Txt> : wide ? <View style={styles.windows}>{windows}</View> : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>{windows}</ScrollView>
      )}
      <Sheet open={edit} onClose={() => setEdit(false)} title={t('Often read')}><SurahPicks picked={often} onChange={(next) => patch('quran', { often: next })} /></Sheet>
    </Section>
  );
}

function PlanForm({ onDone }: { onDone: () => void }) {
  const q = useApp((s) => s.quran);
  const key = useApp((s) => todayKey(s.place));
  const here = q.recent[0]?.page ?? 1;
  const [pages, setPages] = useState(q.plan?.pages ?? 2);
  const [from, setFrom] = useState(q.plan?.from ?? here);
  const left = q.plan ? PAGES - planState(q.plan, q.pages).done.size : PAGES;
  const days = Math.ceil(left / pages);
  return (
    <>
      <Row first title={t('Pages a day')} right={<Stepper label={t('Pages a day')} value={pages} min={1} max={60} onChange={setPages} />} />
      {!q.plan && <Row title={t('Begin at page')} hint={surahName(surahOn(from))} right={<Stepper label={t('Begin at page')} value={from} min={1} max={PAGES} onChange={setFrom} />} />}
      <Txt kind="small" style={{ marginTop: 6 }}>{days <= 1 ? t('The whole Quran in one day.') : t('At this pace you read the whole Quran in {n} days. 20 pages are one juz, so 20 a day finish it in Ramadan.', { n: days })}</Txt>
      <Btn title={q.plan ? t('Save') : t('Begin')} onPress={() => { patch('quran', { plan: q.plan ? { ...q.plan, pages } : { pages, from, start: key } }); onDone(); }} style={{ marginTop: 18 }} />
      {q.plan && (
        <>
          <Btn title={t('Begin again from page 1')} kind="plain" onPress={() => { patch('quran', { plan: { pages, from: 1, start: key }, pages: Object.fromEntries(Object.entries(q.pages).filter(([d]) => d !== key)) }); onDone(); }} />
          <Btn title={t('Stop the daily reading')} kind="danger" onPress={() => { patch('quran', { plan: null }); onDone(); }} />
        </>
      )}
    </>
  );
}
const surahOn = (page: number) => {
  let s = 1;
  while (s < 114 && pageAt({ s: s + 1, a: 1 }) <= page) s++;
  return s;
};

/** Surahs by name or number, one ayah by its reference, and ayahs that hold the words. */
function useFound(query: string, language: string): Item[] {
  const [texts, setTexts] = useState<{ ar: string[][]; bones: string[][]; meaning: string[][]; folded: string[][] } | null>(null);
  const wanted = query.trim().length > 0;
  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    void Promise.all([loadText('ar'), loadText(LANGUAGES.some((l) => l.id === language) ? language : 'en')]).then(([ar, meaning]) => {
      if (!gone) setTexts({ ar, meaning, bones: ar.map((s) => s.map(skeleton)), folded: meaning.map((s) => s.map(fold)) });
    });
    return () => { gone = true; };
  }, [wanted, language]);
  return useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const ref = readRef(q, counts);
    if (ref) return [{ key: 'ref', at: ref, title: refText(ref), hint: t('Page {p}', { p: pageAt(ref) }), named: ref.s }];
    const arabic = isArabic(q);
    const f = fold(q).replace(/^surah? /, '');
    const plain = (s: string) => fold(s).replace(/[ ]/g, '');
    const out: Item[] = surahs.filter((s) => (arabic ? skeleton(s.ar).includes(skeleton(q)) : /^\d+$/.test(q) ? String(s.n) === q : f.length > 1 && (plain(`${s.en}|${t(s.en)}`).includes(f.replace(/ /g, '')) || fold(`${s.meaning} ${t(s.meaning)}`).includes(f)))).map(surahItem);
    if (texts && q.length > 2 && !/^\d+$/.test(q)) {
      const needle = arabic ? skeleton(q) : fold(q);
      const hay = arabic ? texts.bones : texts.folded;
      for (let s = 0; s < 114 && out.length < 60; s++) {
        for (let a = 0; a < hay[s].length && out.length < 60; a++) {
          if (hay[s][a].includes(needle)) out.push({ key: `f${s}:${a}`, at: { s: s + 1, a: a + 1 }, title: refText({ s: s + 1, a: a + 1 }), hint: texts.meaning[s][a], ar: arabic ? texts.ar[s][a] : undefined });
        }
      }
    }
    return out;
  }, [query, texts]);
}

/** Cuts a long ayah so the word that was searched for is visible. */
function around(text: string, words: string) {
  const at = text.toLowerCase().indexOf(words.trim().toLowerCase());
  return at > 90 ? `…${text.slice(text.indexOf(' ', at - 60) + 1)}` : text;
}

const styles = StyleSheet.create({
  wallRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  wallBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  ribbon: { position: 'absolute', top: -2, end: 18 },
  round: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  windows: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 24 },
  line: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 16, minHeight: 68 },
});

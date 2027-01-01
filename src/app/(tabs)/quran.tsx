import { router } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { archPath } from '../../components/Arch';
import { Ribbon } from '../../components/mark';
import { QuranText } from '../../components/quran';
import { PlayBtn, VoicePick } from '../../components/recital';
import { Icon } from '../../components/Icon';
import { Arabic, Btn, Chip, Choice, IconBtn, Page, Press, Progress, Row, Search, Sheet, Stepper, Txt } from '../../components/ui';
import { count, rtl, t } from '../../i18n';
import { fold } from '../../lib/cities.ts';
import { isArabic, PAGES, planState, readRef, skeleton, type Ayah } from '../../lib/quran.ts';
import { todayKey } from '../../state/clock';
import { counts, juzStart, LANGUAGES, loadText, pageAt, refText, type Surah, surahName, surahs, toggleSaved, whereToRead } from '../../state/quran';
import { getReady, recite, useRecital, voiceOf } from '../../state/recite';
import { patch, useApp } from '../../state/store';
import { useTheme } from '../../theme';

type Mode = 'read' | 'listen';
type Tab = 'surah' | 'juz' | 'saved' | 'liked';
type Item = { key: string; at: Ayah; number?: number; title: string; hint?: string; ar?: string; saved?: boolean };
const open = (x: Ayah) => router.push(`/reader?s=${x.s}&a=${x.a}`);
/** Plays from there and shows the player. */
const play = (x: Ayah) => { recite(x); router.push('/player'); };

const surahItem = (s: Surah): Item => ({ key: `s${s.n}`, at: { s: s.n, a: 1 }, number: s.n, title: t(s.en), hint: `${rtl() ? '' : `${s.meaning} · `}${count(s.count, '{n} ayah', '{n} ayahs')}`, ar: s.ar });

export default function QuranTab() {
  const { c } = useTheme();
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
    if (tab === 'juz') return Array.from({ length: 30 }, (_, i) => { const at = juzStart(i + 1); return { key: `j${i}`, at, number: i + 1, title: t('Juz {n}', { n: i + 1 }), hint: t('From {ref}, page {p}', { ref: refText(at), p: pageAt(at) }), ar: surahs[at.s - 1].ar }; });
    if (tab === 'liked') return surahs.filter((s) => q.liked.includes(s.n)).map(surahItem);
    if (tab === 'saved') {
      const here = pageAt(whereToRead(q));
      return [
        ...q.recent.filter((r) => r.page !== here).map((r) => ({ key: `r${r.page}`, at: r, title: refText(r), hint: t('Also being read, page {p}', { p: r.page }), ar: surahs[r.s - 1].ar })),
        ...q.bookmarks.map((b) => ({ key: `b${b.s}:${b.a}`, at: b, title: refText(b), hint: t('Page {p}', { p: pageAt(b) }), ar: surahs[b.s - 1].ar, saved: true })),
      ];
    }
    return surahs.map(surahItem);
  }, [tab, q]);
  const choose = (next: Mode) => { setMode(next); setTab('surah'); if (next === 'listen') getReady(); };
  return (
    <Page root title={t('Quran')} right={<IconBtn icon="sliders-horizontal" label={t('Reading options')} onPress={() => setOptions(true)} style={{ marginEnd: -10 }} />} list={
      <FlatList
        data={searching ? found : items}
        keyExtractor={(i) => i.key}
        renderItem={({ item }) => <Line item={item} words={searching ? query : ''} onPress={listening ? play : open} listening={listening} />}
        initialNumToRender={14}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}
        // Not a component of its own, so that the search field keeps the keyboard.
        ListHeaderComponent={
          <View style={{ gap: 12, paddingBottom: 12 }}>
            <Choice label={t('Read or listen')} options={[{ id: 'read', label: t('Read') }, { id: 'listen', label: t('Listen') }]} value={mode} onChange={choose} />
            <Search value={words} onChange={setWords} placeholder={t('Surah, 2:255, or a word')} />
            {!searching && (
              <>
                {listening ? <ContinueListening /> : <Continue />}
                {!listening && q.plan && <PlanRow />}
                {!listening && <Row icon="brain" title={t('Learn by heart')} hint={t('Ayah by ayah, and it comes back before you forget')} onPress={() => router.push('/memorise')} />}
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
            <PlanRow />
            <View style={{ height: 16 }} />
            <QuranText />
          </Sheet>
        }
        style={{ backgroundColor: c.bg }}
      />
    } />
  );
}

function Line({ item, words, onPress, listening }: { item: Item; words: string; onPress: (x: Ayah) => void; listening: boolean }) {
  const { c } = useTheme();
  const text = item.key[0] === 'f';
  return (
    <View style={[styles.line, { borderTopColor: c.line }]}>
      <Press onPress={() => onPress(item.at)} accessibilityLabel={listening ? t('Play {name}', { name: item.title }) : undefined} style={styles.lineBody}>
        {item.number ? <Numbered n={item.number} /> : null}
        <View style={{ flex: 1, gap: 1 }}>
          <Txt kind="strong">{item.title}</Txt>
          {item.hint ? (text ? <Txt kind="small" numberOfLines={3}>{around(item.hint, words)}</Txt> : <Txt kind="small">{item.hint}</Txt>) : null}
          {text && item.ar ? <Arabic font="quran" size={20} numberOfLines={2}>{item.ar}</Arabic> : null}
        </View>
        {!text && item.ar && !rtl() ? <Arabic font="arabicBold" size={21} line={1.5} color={c.primary}>{item.ar}</Arabic> : null}
        {listening && <Icon name="play" size={20} color={c.primary} filled />}
      </Press>
      {item.saved ? <IconBtn icon="x" size={18} color={c.soft} label={t('Remove {name}', { name: item.title })} onPress={() => toggleSaved(item.at)} style={{ marginEnd: -12 }} /> : null}
    </View>
  );
}

/** The number of a surah or juz, in a small archway. */
function Numbered({ n }: { n: number }) {
  const { c } = useTheme();
  return (
    <View style={styles.number}>
      <Svg width={34} height={40} style={StyleSheet.absoluteFill} aria-hidden><Path d={archPath(34, 40, 0, 0, 5)} fill={c.tint} /></Svg>
      <Txt kind="number" size={13.5} center color={c.onTint} style={{ marginTop: 9 }}>{String(n)}</Txt>
    </View>
  );
}

function Continue() {
  const { c } = useTheme();
  const q = useApp((s) => s.quran);
  const at = whereToRead(q);
  const surah = surahs[at.s - 1];
  const fresh = !q.recent.length && !q.plan && !q.mark;
  return (
    <Press onPress={() => open(at)} style={[styles.wall, { backgroundColor: c.wall }]}>
      {q.mark && <View style={{ alignSelf: 'flex-start', marginTop: -17 }}><Ribbon on height={52} color={c.gold} line={c.gold} /></View>}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt kind="small" color={c.onWallSoft}>{q.mark ? t('Continue from your bookmark') : fresh ? t('Begin') : t('Continue')}</Txt>
        <Txt kind="heading" size={21} color={c.onWall}>{t(surah.en)}</Txt>
        <Txt kind="small" color={c.onWallSoft}>{t('Ayah {a}, page {p}', { a: at.a, p: pageAt(at) })}</Txt>
      </View>
      {!rtl() && <Arabic font="arabicBold" size={33} line={1.5} color={c.gold}>{surah.ar}</Arabic>}
    </Press>
  );
}

/** What was heard last, and the voice. */
function ContinueListening() {
  const { c } = useTheme();
  const q = useApp((s) => s.quran);
  const now = useRecital();
  const [pick, setPick] = useState(false);
  const at = now?.at ?? q.heard ?? { s: 1, a: 1 };
  return (
    <View>
      <View style={[styles.wall, { backgroundColor: c.wall }]}>
        <Press onPress={() => (now ? router.push('/player') : play(at))} style={{ flex: 1, gap: 2 }}>
          <Txt kind="small" color={c.onWallSoft}>{now ? t('Playing now') : q.heard ? t('Go on listening') : t('Begin')}</Txt>
          <Txt kind="heading" size={21} color={c.onWall}>{surahName(at.s)}</Txt>
          <Txt kind="small" color={c.onWallSoft}>{t('Ayah {a} of {all}', { a: at.a, all: surahs[at.s - 1].count })}</Txt>
        </Press>
        <PlayBtn size={54} onPlay={() => play(at)} />
      </View>
      <Row first icon="headphones" title={t(voiceOf(q.listen.voice).name)} hint={t('Tap to hear another voice')} onPress={() => setPick(true)} />
      <Sheet open={pick} onClose={() => setPick(false)} title={t('Voice')}><VoicePick onDone={() => setPick(false)} /></Sheet>
    </View>
  );
}

function PlanRow() {
  const q = useApp((s) => s.quran);
  const key = useApp((s) => todayKey(s.place));
  const [edit, setEdit] = useState(false);
  const done = q.pages[key]?.length ?? 0;
  const all = q.plan ? planState(q.plan, q.pages) : null;
  return (
    <>
      {q.plan && all ? (
        <Press onPress={() => setEdit(true)} style={{ paddingVertical: 14, gap: 7 }} accessibilityLabel={t('Your daily reading: {done} of {all} pages today. Change it', { done, all: q.plan.pages })}>
          <Progress value={done / q.plan.pages} />
          <View style={{ flexDirection: 'row' }}>
            <Txt kind="small" style={{ flex: 1 }}>{done >= q.plan.pages ? t("Today's reading is done") : t('{done} of {all} pages today', { done, all: q.plan.pages })}</Txt>
            <Txt kind="small">{all.next ? t('{n} of 604 in all', { n: all.done.size }) : t('The whole Quran is read')}</Txt>
          </View>
        </Press>
      ) : (
        <Row first icon="target" title={t('Read a little every day')} hint={t('Choose how many pages, from one a day')} onPress={() => setEdit(true)} />
      )}
      <Sheet open={edit} onClose={() => setEdit(false)} title={t('Daily reading')}><PlanForm onDone={() => setEdit(false)} /></Sheet>
    </>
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
    if (ref) return [{ key: 'ref', at: ref, title: refText(ref), hint: t('Page {p}', { p: pageAt(ref) }), ar: surahs[ref.s - 1].ar }];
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
  wall: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 16 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  lineBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, minHeight: 62 },
  number: { width: 34, height: 40, alignItems: 'center', justifyContent: 'center' },
});

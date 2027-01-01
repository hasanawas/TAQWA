import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Lattice } from '../components/Lattice';
import { archPath } from '../components/Arch';
import { EveryDay } from '../components/EveryDay';
import { Arabic, Btn, Chip, Cover, IconBtn, Page, Press, Progress, Search, Sheet, Txt } from '../components/ui';
import { count, source, t } from '../i18n';
import { longestWord } from '../lib/fit.ts';
import { knock, tick } from '../native/haptics';
import { side } from '../native/side';
import { shareText } from '../native/share';
import { useSize } from '../native/size';
import { useToday } from '../state/clock';
import { nameOn } from '../state/daily';
import { findNames, NAMES, toggleKnown, toggleSavedName } from '../state/names';
import { LANGUAGES, refText, useText } from '../state/quran';
import { patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';

/** A name in its window. The window is lit once the name is learned. */
function NameWindow({ i, width, lit, onWall }: { i: number; width: number; lit?: boolean; onWall?: boolean }) {
  const { c } = useTheme();
  const height = Math.round(width * 1.16);
  const { ar } = NAMES[i];
  const long = ar.includes(' ');
  const fill = lit ? c.tone('#0B6B50') : onWall ? (c.dark ? '#FFFFFF0F' : '#FFFFFF1A') : c.tint;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <View style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height} aria-hidden>
          <Path d={archPath(width - 2, height - 2, 1, 1, width * 0.06)} fill={fill} stroke={lit ? c.gold : onWall ? c.onWallSoft : c.primary} strokeOpacity={lit ? 1 : 0.4} strokeWidth={width > 150 ? 1.8 : 1.2} />
          {lit && <Circle cx={width / 2} cy={height * 0.86} r={width * 0.028} fill={c.gold} />}
        </Svg>
      </View>
      <Arabic font="arabicBold" center size={Math.round(width * (long ? 0.15 : ar.length > 13 ? 0.215 : 0.245))} line={1.75} color={lit || onWall ? '#FAF8F0' : c.onTint} style={{ marginTop: height * 0.12, maxWidth: width * 0.92 }}>{ar}</Arabic>
    </View>
  );
}

type Show = 'all' | 'new' | 'saved';

export function Names({ root }: { root?: boolean }) {
  const { n } = useLocalSearchParams<{ n?: string }>();
  return <Wall key={n} asked={Number(n ?? -1)} root={root} />;
}

/** The 99 names as a wall of windows. */
function Wall({ asked, root }: { asked: number; root?: boolean }) {
  const { c, fs } = useTheme();
  const { width } = useSize();
  // Two in a row where the meanings are long words or the text is large.
  const longest = useMemo(() => Math.max(...NAMES.map((name) => longestWord(t(name.en)))), []);
  const columns = longest * fs(11.4) > (width - 40) / 3 - 8 ? 2 : 3;
  const room = (width - 40) / columns - 8;
  const { day } = useToday();
  const known = useApp((s) => s.names99.known);
  const saved = useApp((s) => s.names99.saved);
  const [open, setOpen] = useState<number | null>(NAMES[asked] ? asked : null);
  const [learn, setLearn] = useState(false);
  const [words, setWords] = useState('');
  const [show, setShow] = useState<Show>('all');
  const today = nameOn(day);
  const list = useMemo(() => {
    const found = findNames(words);
    return show === 'all' ? found : show === 'new' ? found.filter((i) => !known.includes(i)) : found.filter((i) => saved.includes(i));
  }, [words, show, known, saved]);
  // Three to a row. Empty places keep the last row in line.
  const cells = useMemo(() => [...list, ...Array.from({ length: (columns - (list.length % columns)) % columns }, () => -1)], [list, columns]);

  const head = (
    <View style={{ paddingBottom: 14 }}>
      <Press onPress={() => setOpen(today)} accessibilityLabel={`${t('Name of the day')}, ${t(NAMES[today].tr)}, ${t(NAMES[today].en)}`} style={[styles.day, { backgroundColor: c.wall }]}>
        <Lattice height={190} />
        <NameWindow i={today} width={116} lit={known.includes(today)} onWall />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt kind="small" color={c.gold}>{t('Name of the day')}</Txt>
          <Txt kind="heading" size={22} fit={width - 222} color={c.onWall}>{t(NAMES[today].tr)}</Txt>
          <Txt fit={width - 222} color={c.onWallSoft}>{t(NAMES[today].en)}</Txt>
        </View>
      </Press>
      <Txt kind="small" style={{ marginTop: 16 }}>{t('The Prophet ﷺ said that Allah has ninety-nine names, and that whoever knows them will enter Paradise (Sahih al-Bukhari 2736).')}</Txt>
      <View style={styles.learn}>
        <View style={{ flex: 1, gap: 8 }}>
          <Txt kind="strong">{known.length ? t('{n} of 99 learned', { n: known.length }) : t('Learn them a few at a time')}</Txt>
          <Progress value={known.length / NAMES.length} />
        </View>
        {known.length < NAMES.length && <Btn title={known.length ? t('Go on') : t('Begin')} onPress={() => setLearn(true)} style={{ minHeight: 46, paddingVertical: 8 }} />}
      </View>
      <Search value={words} onChange={setWords} placeholder={t('Search a name or a meaning')} />
      <View style={styles.tabs}>
        <Chip label={t('All')} on={show === 'all'} onPress={() => setShow('all')} />
        <Chip label={t('Not learned yet')} on={show === 'new'} onPress={() => setShow('new')} />
        <Chip label={t('Saved')} icon="bookmark-simple" on={show === 'saved'} onPress={() => setShow('saved')} />
      </View>
    </View>
  );
  const foot = (
    <>
      <EveryDay id="name" />
      <Txt kind="small" style={{ marginTop: 24 }}>{t('This well-known list is in Jami at-Tirmidhi (3507). The list itself is weak, so scholars differ on a few of the names in it. Allah has more names than we know.')}</Txt>
    </>
  );
  return (
    <>
      <Page root={root} title={t('Names of Allah')} list={
        <FlatList
          data={cells}
          key={columns}
          numColumns={columns}
          keyExtractor={(i, at) => (i < 0 ? `empty${at}` : String(i))}
          initialNumToRender={5}
          extraData={known}
          renderItem={({ item: i }) =>
            i < 0 ? <View style={{ flex: 1 }} /> : (
              <Press onPress={() => setOpen(i)} accessibilityLabel={`${t(NAMES[i].tr)}, ${t(NAMES[i].en)}${known.includes(i) ? `, ${t('learned')}` : ''}`} style={styles.cell}>
                <NameWindow i={i} width={columns === 3 ? 94 : 112} lit={known.includes(i)} />
                <Txt kind="strong" size={14} center fit={room} style={{ marginTop: 6 }}>{t(NAMES[i].tr)}</Txt>
                <Txt kind="tiny" center fit={room}>{t(NAMES[i].en)}</Txt>
              </Press>
            )
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 44 }}
          ListHeaderComponent={head}
          ListEmptyComponent={<Txt kind="small" style={{ paddingVertical: 20 }}>{words ? t('Nothing found. Try another word.') : show === 'new' ? t('You have learned all of them.') : t('Tap the bookmark on a name to keep it here.')}</Txt>}
          ListFooterComponent={foot}
        />
      } />
      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open !== null ? t('Name {n} of 99', { n: open + 1 }) : ''}>
        {open !== null && <NameSheet i={open} go={setOpen} />}
      </Sheet>
      {learn && <Learn onClose={() => setLearn(false)} />}
    </>
  );
}

function NameSheet({ i, go }: { i: number; go: (i: number) => void }) {
  const { c } = useTheme();
  const n = NAMES[i];
  const known = useApp((s) => s.names99.known.includes(i));
  const saved = useApp((s) => s.names99.saved.includes(i));
  const font = useApp((s) => s.quran.font) === 'amiri' ? 'quran' : 'quranAlt';
  const language = useApp((s) => s.quran.language);
  const ar = useText(n.ayah ? 'ar' : null);
  const en = useText(n.ayah ? language : null);
  const x = n.ayah;
  const text = `${t(n.tr)} (${n.ar})\n${t(n.en)}`;
  return (
    <View style={{ gap: 16 }}>
      <View style={[styles.big, { backgroundColor: c.wall }]}>
        <IconBtn icon="caret-left" color={c.onWall} label={t('Name before')} onPress={() => go((i + NAMES.length - 1) % NAMES.length)} />
        <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <NameWindow i={i} width={164} lit={known} onWall />
          <Txt kind="heading" size={23} center color={c.onWall} style={{ marginTop: 8 }}>{t(n.tr)}</Txt>
          <Txt center color={c.onWallSoft}>{t(n.en)}</Txt>
        </View>
        <IconBtn icon="caret-right" color={c.onWall} label={t('Next name')} onPress={() => go((i + 1) % NAMES.length)} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Btn kind={known ? 'soft' : 'main'} icon={known ? 'check' : undefined} title={known ? t('Learned') : t('I know this name')} onPress={() => toggleKnown(i)} style={{ flex: 1, marginEnd: 8 }} />
        <IconBtn icon="bookmark-simple" filled={saved} color={saved ? c.primary : c.soft} label={saved ? t('Take out of saved') : t('Save this name')} onPress={() => toggleSavedName(i)} />
        <IconBtn icon="share-network" color={c.soft} label={t('Share')} onPress={() => void shareText(text)} />
      </View>
      {x && (
        <View style={{ gap: 10 }}>
          <Txt kind="strong">{n.inOtherWords ? t('What the Quran says about it') : t('In the Quran')}</Txt>
          {/* The room is kept while the text is being read. */}
          {ar && en ? (
            <>
              <Arabic font={font} size={23}>{ar[x.s - 1][x.a - 1]}</Arabic>
              <Txt style={LANGUAGES.find((l) => l.id === language)?.rtl && { writingDirection: 'rtl', textAlign: side('right') }}>{en[x.s - 1][x.a - 1]}</Txt>
            </>
          ) : <View style={{ height: 120 }} />}
          <Press onPress={() => router.push(`/reader?s=${x.s}&a=${x.a}`)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Txt kind="small" color={c.primary} style={{ fontFamily: F.strong }}>{t('Open {ayah}', { ayah: refText(x) })}</Txt></Press>
        </View>
      )}
      {n.hadith && <Txt kind="small">{t('This name is known from a hadith: {source}.', { source: source(n.hadith) })}</Txt>}
      {!x && !n.hadith && <Txt kind="small">{t('This name is only in the list of Jami at-Tirmidhi (3507).')}</Txt>}
    </View>
  );
}

const TEN = 10;
/** Ten names at a time: look at the Arabic, say what it means, then see if you knew it. */
function Learn({ onClose }: { onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const known = useApp((s) => s.names99.known);
  const pick = () => NAMES.flatMap((_, i) => (known.includes(i) ? [] : [i])).slice(0, TEN);
  const [queue, setQueue] = useState(pick);
  const [size, setSize] = useState(queue.length);
  const [seen, setSeen] = useState(false);
  const i = queue[0] as number | undefined;
  const answer = (yes: boolean) => {
    if (i === undefined) return;
    if (yes) patch('names99', { known: [...known, i] });
    setQueue(yes ? queue.slice(1) : [...queue.slice(1), i]);
    setSeen(false);
    if (yes && queue.length === 1) knock();
    else tick();
  };
  const more = () => {
    const next = pick();
    setQueue(next);
    setSize(next.length);
  };
  return (
    <Cover onClose={onClose}>
      <View style={{ flex: 1, backgroundColor: c.wall, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}><Progress value={1 - queue.length / size} color={c.gold} track="#FFFFFF2B" /></View>
          <Txt kind="small" color={c.onWallSoft}>{t('{n} of {all}', { n: size - queue.length, all: size })}</Txt>
          <IconBtn icon="x" color={c.onWall} label={t('Close')} onPress={onClose} />
        </View>
        {i !== undefined ? (
          <>
            <Press quiet onPress={() => { setSeen(true); tick(); }} accessibilityLabel={seen ? `${t(NAMES[i].tr)}, ${t(NAMES[i].en)}` : t('Show the meaning')} style={styles.card}>
              <NameWindow i={i} width={236} lit={seen} onWall />
              <View style={{ minHeight: 100, alignItems: 'center', marginTop: 22, gap: 4 }}>
                {seen ? (
                  <>
                    <Txt kind="title" center color={c.onWall}>{t(NAMES[i].tr)}</Txt>
                    <Txt size={18} center color={c.onWallSoft}>{t(NAMES[i].en)}</Txt>
                  </>
                ) : (
                  <Txt center color={c.onWallSoft}>{t('Say its name and meaning, then tap to look')}</Txt>
                )}
              </View>
            </Press>
            {seen ? (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Btn kind="wall" title={t('Show it again')} onPress={() => answer(false)} style={{ flex: 1, backgroundColor: c.wallRaised }} />
                <Btn kind="gold" title={t('I know it')} onPress={() => answer(true)} style={{ flex: 1 }} />
              </View>
            ) : (
              <Btn kind="gold" title={t('Show the meaning')} onPress={() => setSeen(true)} />
            )}
          </>
        ) : (
          <>
            <View style={[styles.card, { gap: 8 }]}>
              <Txt kind="title" center color={c.onWall}>{count(size, 'One name learned', '{n} names learned')}</Txt>
              <Txt center color={c.onWallSoft}>{known.length < NAMES.length ? t('{n} of 99 windows are lit. Come back tomorrow, or go on now.', { n: known.length }) : t('All 99 windows are lit. May Allah make you live by them.')}</Txt>
            </View>
            {known.length < NAMES.length && <Btn kind="gold" title={t('Learn more now')} onPress={more} style={{ marginBottom: 10 }} />}
            <Btn kind="wall" title={t('Done')} onPress={onClose} style={{ backgroundColor: c.wallRaised }} />
          </>
        )}
      </View>
    </Cover>
  );
}

const styles = StyleSheet.create({
  day: { flexDirection: 'row', alignItems: 'center', gap: 18, borderRadius: 24, paddingVertical: 18, paddingHorizontal: 20, marginTop: 6, overflow: 'hidden' },
  learn: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 18, marginBottom: 18 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  cell: { flex: 1, alignItems: 'center', paddingHorizontal: 4, paddingVertical: 10 },
  big: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, paddingVertical: 20 },
  card: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

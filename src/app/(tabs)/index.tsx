import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DayWindow, Door } from '../../components/Arch';
import { DayDial } from '../../components/DayDial';
import { Icon } from '../../components/Icon';
import { Lattice } from '../../components/Lattice';
import { PagePicture, Scene } from '../../components/Scene';
import { Next, SkyWindow } from '../../components/SkyWindow';
import { StatusInk } from '../../components/StatusInk';
import { Arabic, Box, Btn, Divider, Leaf, Press, Progress, Row, Section, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import NAMES from '../../data/names.json';
import { placeName } from '../../lib/cities.ts';
import { textWidth } from '../../lib/fit.ts';
import { fromHijri, HIJRI_MONTHS, KEY_DAYS } from '../../lib/hijri.ts';
import { jamaahAt, prayerName, PRAYERS, TIMES, type Prayer, type TimeKey } from '../../lib/prayer.ts';
import { addDays, clockText, dayKey, daysBetween, MONTHS, SHORT_DAYS, TINY_DAYS, weekday, WEEKDAYS } from '../../lib/time.ts';
import { column, Room, useArea, useMenu, useSize } from '../../native/size';
import { rightNow } from '../../state/right-now';
import { use24, useNames, useNow, type Now } from '../../state/clock';
import { hadithOn, hadithSource, hadithWords, nameOn } from '../../state/daily';
import { markPrayer } from '../../state/log';
import { dueAyahs, nextToLearn } from '../../state/memorise';
import { pageAt, refText, surahName, surahs, whereToRead } from '../../state/quran';
import { hijriAdjust, isRest, set, useApp, type TodayId } from '../../state/store';
import { dueWords, knownWords, wordToday } from '../../state/words';
import { F, useTheme } from '../../theme';

export default function Today() {
  const now = useNow();
  const welcomed = useApp((s) => s.welcomed);
  if (!welcomed) return <Redirect href="/welcome" />;
  return now ? <TodayPage now={now} /> : <NoPlace />;
}

/** Shown when the welcome steps were skipped. */
function NoPlace() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.wall, paddingTop: insets.top, justifyContent: 'center', padding: 28 }}>
      <StatusInk onWall />
      <Lattice height={420} />
      <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center', alignItems: 'center', gap: 14 }}>
        <Scene scene="qibla" width={112} edge />
        <Txt kind="title" center color={c.onWall} style={{ marginTop: 10 }}>{t('Where are you?')}</Txt>
        <Txt center color={c.onWallSoft}>{t('Prayer times and the Qibla depend on your place. It is kept on your phone and never sent anywhere.')}</Txt>
        <Btn title={t('Choose my place')} kind="gold" onPress={() => router.push('/place')} style={{ marginTop: 10, alignSelf: 'stretch' }} />
      </View>
    </View>
  );
}

/** With room for two columns, these stand on the side where reading begins and everything else on the other. */
const FIRST: TodayId[] = ['prayers', 'week', 'tasbih', 'next'];
const GAP = 28;
const WIDE = 1120;

function TodayPage({ now }: { now: Now }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useSize();
  const area = useArea();
  const wide = useMenu() !== 'bottom';
  const layout = useApp((s) => s.today);
  const sky = useApp((s) => s.design.sky);
  const parts: Record<TodayId, () => React.ReactNode> = {
    prayers: () => <Prayers key="prayers" now={now} />,
    now: () => <RightNow key="now" now={now} />,
    hadith: () => <HadithToday key="hadith" now={now} />,
    quran: () => <Reading key="quran" now={now} />,
    tasbih: () => <Counting key="tasbih" now={now} />,
    week: () => <Week key="week" now={now} />,
    name: () => <NameOfDay key="name" now={now} />,
    next: () => <Coming key="next" now={now} />,
    learn: () => <Learning key="learn" now={now} />,
  };
  const shown = layout.filter((p) => p.on).map((p) => p.id);
  const sides = [shown.filter((id) => FIRST.includes(id)), shown.filter((id) => !FIRST.includes(id))];
  const two = area >= 960 && sides.every((x) => x.length);
  const room = (Math.min(area, WIDE) - 40 - GAP) / 2;
  const frame = two ? styles.wide : column;
  return (
    <ScrollView style={{ backgroundColor: c.bg }} showsVerticalScrollIndicator={wide} contentContainerStyle={{ paddingBottom: 32 }}>
      <StatusInk onWall />
      <View style={[styles.above, { backgroundColor: c.wall }]} />
      <View style={{ backgroundColor: c.wall, paddingTop: insets.top + (wide ? 22 : 10) }}>
        <Lattice height={insets.top + 330} />
        <View style={frame}><Heading now={now} /></View>
        <View style={{ alignItems: 'center', marginTop: wide ? -18 : 14 }}>
          {sky === 'dial' ? <DayDial now={now} width={Math.min(width - 76, 296)} /> : sky === 'plain' ? <View style={{ paddingTop: 10, paddingBottom: 30 }}><Next now={now} most={1.3} size={64} /></View> : <SkyWindow now={now} width={Math.min(width - 76, 312)} />}
        </View>
      </View>
      <View style={[frame, { paddingHorizontal: 20 }, two && { flexDirection: 'row', gap: GAP }]}>
        {two ? sides.map((ids, i) => (
          // The room counts the margins of a page too.
          <Room.Provider key={i} value={{ width: room + 40, height }}><View style={{ flex: 1, marginTop: ids[0] === 'prayers' ? 0 : -8 }}>{ids.map((id) => parts[id]?.())}</View></Room.Provider>
        )) : shown.map((id) => parts[id]?.())}
      </View>
      <Btn kind="plain" icon="sliders-horizontal" title={t('Choose what this page shows')} onPress={() => router.push('/settings/today')} style={{ marginTop: 20, alignSelf: 'center' }} />
    </ScrollView>
  );
}

function Heading({ now }: { now: Now }) {
  const { c, fs } = useTheme();
  const { hijri: h, day } = now;
  const dates = [`${t(WEEKDAYS[weekday(day)])}, ${day.d} ${t(MONTHS[day.m - 1])}`, `${h.d} ${t(HIJRI_MONTHS[h.m - 1])} ${h.y}`];
  const dot = fs(12, 1.4);
  return (
    <View style={styles.heading}>
      <Press onPress={() => router.push('/place')} accessibilityLabel={t('Place: {name}. Change it', { name: placeName(now.place) })} style={{ flex: 1, paddingVertical: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt kind="heading" color={c.onWall} numberOfLines={1} style={{ flexShrink: 1 }}>{placeName(now.place)}</Txt>
          <Icon name="caret-down" size={14} color={c.onWallSoft} />
        </View>
        {/* On one line, or one below the other. Each has a dot in front, which is cut off where a line begins. */}
        <View style={{ overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginStart: -dot }}>
            {dates.map((date) => (
              <View key={date} style={{ flexDirection: 'row', maxWidth: '100%' }}>
                <Txt kind="small" most={1.4} center color={c.onWallSoft} style={{ width: dot }}>·</Txt>
                <Txt kind="small" most={1.4} color={c.onWallSoft} style={{ flexShrink: 1 }}>{date}</Txt>
              </View>
            ))}
          </View>
        </View>
      </Press>
      <Press accessibilityLabel={t('Qibla')} onPress={() => router.push('/qibla')} style={[styles.round, { backgroundColor: c.wallRaised }]}>
        <Icon name="compass" color={c.onWall} />
      </Press>
      <Press accessibilityLabel={t('Reminders')} onPress={() => router.push('/reminders')} style={[styles.round, { backgroundColor: c.wallRaised }]}>
        <Icon name="bell" color={c.onWall} />
      </Press>
    </View>
  );
}

function Prayers({ now }: { now: Now }) {
  const from = useApp((s) => s.restFrom);
  const quiet = useApp((s) => s.restQuiet);
  return (
    <Box style={{ marginTop: 20 }}>
      {TIMES.map((k, i) => <PrayerRow key={k} k={k} now={now} first={i === 0} />)}
      {from && <Row icon="bed" title={t('Rest days')} hint={quiet ? t('Prayer reminders are quiet') : undefined} onPress={() => router.push('/log')} />}
    </Box>
  );
}

function PrayerRow({ k, now, first }: { k: TimeKey; now: Now; first: boolean }) {
  const { c, fs } = useTheme();
  const { width } = useSize();
  const names = useNames();
  const h24 = use24();
  const isPrayer = k !== 'sunrise';
  const mark = useApp((s) => (isPrayer ? s.log[now.key]?.[k as Prayer] : undefined));
  const bell = useApp((s) => s.remindersOn && s.reminders.some((r) => r.on && r.prayer === k));
  const jamaah = useApp((s) => (isPrayer ? s.jamaah[k as Prayer] : undefined));
  const at = now.today[k];
  const [time, half] = clockText(at, now.place.tz, h24);
  const here = now.current.now === k && now.ms >= at;
  const name = prayerName(names, k, now.day);
  const come = now.ms >= at;
  // What the name has beside the door, the time and the bell.
  const room = width - 167 - fs(20) * 2.8 - (half ? 4 + fs(22) : 0);
  const note = here ? t('Now') : jamaah?.on ? t("Jama'ah {time}", { time: clockText(jamaahAt(jamaah, at, now.day, now.place.tz), now.place.tz, h24).join(' ').trim() }) : '';
  return (
    <View style={[styles.prayer, here && { backgroundColor: c.tint }]}>
      {!first && <Divider start={64} />}
      {isPrayer ? (
        <Press
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!mark && mark !== 'missed' }}
          aria-checked={!!mark && mark !== 'missed'}
          accessibilityLabel={t('{name} prayed', { name })}
          disabled={!come}
          onPress={() => markPrayer(now.key, k as Prayer, mark ? undefined : 'done')}
          style={styles.doorBtn}
        >
          <Door mark={mark} open={here} size={36} />
        </Press>
      ) : (
        <View style={styles.doorBtn}><Icon name="sun-horizon" size={24} color={c.soft} /></View>
      )}
      <Press onPress={() => router.push(`/prayer/${k}`)} accessibilityLabel={`${name}, ${time} ${half}${note ? `, ${note}` : ''}`} style={styles.prayerBody}>
        <View style={{ flex: 1 }}>
          <Txt size={17} fit={room} style={{ fontFamily: here ? F.strong : F.medium }} color={isPrayer ? c.text : c.soft}>{name}</Txt>
          {note ? <Txt kind="tiny" color={here ? c.onTint : c.soft}>{note}</Txt> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
          <Txt kind="number" size={20} color={isPrayer ? c.text : c.soft}>{time}</Txt>
          {half ? <Txt kind="tiny" numberOfLines={1} color={here ? c.onTint : c.soft} style={{ minWidth: fs(22) }}>{half}</Txt> : null}
        </View>
        <Icon name={bell ? 'bell' : 'bell-slash'} size={19} color={bell ? c.primary : c.faint} filled={bell} />
      </Press>
    </View>
  );
}

function RightNow({ now }: { now: Now }) {
  const state = useApp((s) => s);
  const ideas = rightNow(now, state).slice(0, 2);
  if (!ideas.length) return null;
  return (
    <Section box title={t('Good to do now')}>
      {ideas.map((x, i) => <Row key={x.id} first={i === 0} lead={<PagePicture to={x.opens} icon={x.icon} width={44} />} title={x.title} hint={x.text} onPress={() => router.push(x.opens as '/')} />)}
    </Section>
  );
}

function HadithToday({ now }: { now: Now }) {
  const { c } = useTheme();
  const h = hadithOn(now.day, useApp(hijriAdjust));
  return (
    <Section title={t('Hadith of the day')} action={<More title={t('More hadith')} to="/hadith" />}>
      <Press feel="push" onPress={() => router.push('/hadith')} style={[styles.hadith, { backgroundColor: c.wall }]}>
        <Lattice height={190} />
        {h.ctx ? <Txt kind="small" color={c.onWallSoft}>{t(h.ctx)}</Txt> : null}
        <Txt size={19} numberOfLines={7} color={c.onWall}>{hadithWords(h)}</Txt>
        <Txt kind="small" color={c.gold} style={{ fontFamily: F.strong }}>{hadithSource(h)}</Txt>
      </Press>
    </Section>
  );
}

/** The way from a part of this page to the page with everything. */
const More = ({ title, to }: { title: string; to: '/hadith' | '/log' }) => <Btn title={title} kind="plain" onPress={() => router.push(to)} style={{ minHeight: 44, paddingHorizontal: 8, marginEnd: -8 }} />;

function Reading({ now }: { now: Now }) {
  const { c } = useTheme();
  const q = useApp((s) => s.quran);
  const at = whereToRead(q);
  const surah = surahs[at.s - 1];
  const fresh = !q.recent.length && !q.plan && !q.mark;
  const done = q.pages[now.key]?.length ?? 0;
  return (
    <Section box title={t('Quran')}>
      <Press feel="row" onPress={() => router.push(`/reader?s=${at.s}&a=${at.a}`)} style={styles.line}>
        <Scene scene="quran" width={44} />
        <View style={{ flex: 1, gap: 1 }}>
          <Txt style={{ fontFamily: F.medium }}>{fresh ? t('Begin with Al-Fatihah') : t('Continue {name}', { name: surahName(at.s) })}</Txt>
          <Txt kind="small">{fresh ? t('Your place is kept each time you read') : t('Ayah {a}, page {p}', { a: at.a, p: pageAt(at) })}</Txt>
        </View>
        <Arabic font="arabicBold" size={26} line={1.5} color={c.primary}>{surah.ar}</Arabic>
      </Press>
      {q.plan ? (
        <View style={{ gap: 8, paddingHorizontal: 16, paddingTop: 2, paddingBottom: 16 }}>
          <Progress value={done / q.plan.pages} />
          <Txt kind="small">{done >= q.plan.pages ? t("Today's reading is done") : t('{done} of {all} pages today', { done, all: q.plan.pages })}</Txt>
        </View>
      ) : null}
    </Section>
  );
}

/** What is learned by heart, and the word of the day. Only for those who began with it. */
function Learning({ now }: { now: Now }) {
  const memory = useApp((s) => s.memorise);
  const words = useApp((s) => s.words);
  const due = dueAyahs(memory, now.key).length;
  const next = nextToLearn(memory);
  const memorising = memory.surahs.length > 0;
  const learning = knownWords(words).length > 0;
  const word = learning ? wordToday(words, now.key) : undefined;
  const check = dueWords(words, now.key).length;
  if (!memorising && !learning) return null;
  return (
    <Section box title={t('Learning')}>
      {memorising && <Row first icon="brain" title={due ? count(due, '1 ayah to review', '{n} ayahs to review') : t('Learn by heart')} hint={due ? t('Say them from memory before they slip away.') : next ? t('Your next ayah: {ref}', { ref: refText(next) }) : undefined} onPress={() => router.push(due ? '/memorise/review' : '/memorise')} />}
      {learning && <Row first={!memorising} icon="chat-text" title={word ? t("Today's word: {word}", { word: word.ar }) : t('Words of the prayer')} hint={check ? count(check, '1 word to check', '{n} words to check') : undefined} onPress={() => router.push('/words')} />}
    </Section>
  );
}

function Counting({ now }: { now: Now }) {
  const totals = useApp((s) => s.tasbih.totals[now.key]);
  const after = useApp((s) => s.tasbih.after);
  const today = totals ? Object.values(totals).reduce((a, b) => a + b, 0) : 0;
  const start = () => {
    set((s) => ({ tasbih: { ...s.tasbih, current: 'subhanallah', step: 0, count: 0, rounds: 0 } }));
    router.push('/tasbih');
  };
  return (
    <Section box title={t('Tasbih')}>
      <Row first icon="beads" title={t('After the prayer')} hint={after.join(' · ')} onPress={start} />
      <Row icon="repeat" title={t('Count freely')} hint={today ? count(today, '{n} counted today', '{n} counted today') : t('Nothing counted yet today')} onPress={() => router.push('/tasbih')} />
    </Section>
  );
}

function Week({ now }: { now: Now }) {
  const { c, fs } = useTheme();
  const log = useApp((s) => s.log);
  const rest = useApp((s) => s.rest);
  const restFrom = useApp((s) => s.restFrom);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(now.day, i - 6)), [now.day]);
  const room = (useSize().width - 72) / 7 - 4;
  const names = SHORT_DAYS.every((name) => textWidth(t(name)) * fs(12.5) <= room) ? SHORT_DAYS : TINY_DAYS;
  return (
    <Section title={t('Your week')} action={<More title={t('Prayer log')} to="/log" />}>
      <Press feel="push" onPress={() => router.push('/log')} accessibilityLabel={t('Your week of prayers. Open the prayer log')}>
        <Box style={styles.week}>
          {days.map((d) => {
            const key = dayKey(d);
            const n = PRAYERS.filter((p) => log[key]?.[p] && log[key]?.[p] !== 'missed').length;
            const isToday = key === now.key;
            return (
              <View key={key} style={{ alignItems: 'center', gap: 6, width: '14.28%' }}>
                <DayWindow light share={n / 5} today={isToday} rest={isRest({ rest, restFrom }, key)} />
                <Txt kind="tiny" color={isToday ? c.primary : c.soft} style={isToday && { fontFamily: F.strong }}>{t(names[weekday(d)])}</Txt>
              </View>
            );
          })}
        </Box>
      </Press>
    </Section>
  );
}

function NameOfDay({ now }: { now: Now }) {
  const { c } = useTheme();
  const i = nameOn(now.day);
  const [ar, tr, en] = NAMES[i];
  return (
    <Section box title={t('A name of Allah')}>
      <Press feel="row" onPress={() => router.push(`/names?n=${i}`)} style={styles.line}>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt style={{ fontFamily: F.medium }}>{t(tr)}</Txt>
          <Txt kind="small">{t(en)}</Txt>
        </View>
        <Arabic font="arabicBold" size={30} line={1.5} color={c.primary}>{ar}</Arabic>
      </Press>
    </Section>
  );
}

function Coming({ now }: { now: Now }) {
  const adjust = useApp(hijriAdjust);
  const next = useMemo(
    () =>
      [0, 1]
        .flatMap((y) => KEY_DAYS.map((k) => ({ k, day: fromHijri({ y: now.hijri.y + y, m: k.m, d: k.d }, adjust) })))
        .map((x) => ({ ...x, left: daysBetween(now.day, x.day) }))
        .filter((x) => x.left > 0)
        .sort((a, b) => a.left - b.left)
        .slice(0, 2),
    [now.day, now.hijri.y, adjust],
  );
  return (
    <Section box title={t('Coming up')}>
      {next.map(({ k, day, left }, i) => (
        <Row key={k.name} first={i === 0} lead={<Leaf day={day} />} title={t(k.name)} hint={`${t(WEEKDAYS[weekday(day)])}, ${day.d} ${t(MONTHS[day.m - 1])}`} value={left === 1 ? t('Tomorrow') : t('in {n} days', { n: left })} onPress={() => router.push('/calendar')} />
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  above: { position: 'absolute', top: -600, left: 0, right: 0, height: 600 },
  wide: { width: '100%', maxWidth: WIDE, alignSelf: 'center' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  prayer: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: 16 },
  doorBtn: { width: 48, height: 52, alignItems: 'flex-start', justifyContent: 'center' },
  prayerBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingHorizontal: 16, paddingVertical: 10 },
  hadith: { gap: 10, borderRadius: 24, padding: 20, overflow: 'hidden' },
  week: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 16, paddingBottom: 13 },
});

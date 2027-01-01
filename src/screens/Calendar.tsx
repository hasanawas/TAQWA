import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { archPath } from '../components/Arch';
import { Wall } from '../components/Lattice';
import { MonthGrid } from '../components/MonthGrid';
import { MoonWindow } from '../components/Moon';
import { Arabic, Box, Btn, Card, Choice, IconBtn, Leaf, Page, Press, Row, Section, Toggle, Txt } from '../components/ui';
import { rtl, t } from '../i18n';
import { fromHijri, HIJRI_MONTHS, HIJRI_MONTHS_AR, hijriMonthLength, KEY_DAYS, keyDaysOn, nextHijriMonth, noFasting, toHijri, type Hijri } from '../lib/hijri.ts';
import { goodToFast } from '../lib/fasting.ts';
import { moonPhase } from '../lib/sky.ts';
import { clockText, dayKey, daysBetween, daysInMonth, momentOf, MONTHS, parseKey, weekday, WEEKDAYS, type Day } from '../lib/time.ts';
import { side } from '../native/side';
import { useSize } from '../native/size';
import { use24, useNames, useToday } from '../state/clock';
import { flipFast } from '../state/log';
import { hijriAdjust, patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';

const away = (n: number) => (n === 0 ? t('Today') : n === 1 ? t('Tomorrow') : n === -1 ? t('Yesterday') : n > 0 ? t('In {n} days', { n }) : t('{n} days ago', { n: -n }));
const longDate = (d: Day) => `${t(WEEKDAYS[weekday(d)])}, ${d.d} ${t(MONTHS[d.m - 1])} ${d.y}`;

export function Calendar({ root }: { root?: boolean }) {
  const { c } = useTheme();
  const { day: today, hijri: h0, key: todayKey } = useToday();
  const adjust = useApp(hijriAdjust);
  const by = useApp((s) => s.look.calendar);
  const [month, setMonth] = useState<{ y: number; m: number } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const hijri = by === 'hijri';
  const cell = Math.min(44, Math.floor((useSize().width - 58) / 7));
  const at = month ?? (hijri ? { y: h0.y, m: h0.m } : { y: today.y, m: today.m });
  const { y, m } = at;
  const days = useMemo(
    () => (hijri ? Array.from({ length: hijriMonthLength(y, m) }, (_, i) => fromHijri({ y, m, d: i + 1 }, adjust)) : Array.from({ length: daysInMonth(y, m) }, (_, i) => ({ y, m, d: i + 1 }))),
    [hijri, y, m, adjust],
  );
  const go = (n: number) => setMonth(hijri ? nextHijriMonth(y, m, n) : { y: Math.floor((y * 12 + m - 1 + n) / 12), m: ((y * 12 + m - 1 + n) % 12) + 1 });
  const show = (d: Day) => {
    const h = toHijri(d, adjust);
    setMonth(hijri ? { y: h.y, m: h.m } : { y: d.y, m: d.m });
    setPicked(dayKey(d));
  };
  const chosen = picked ? parseKey(picked) : today;
  // The other calendar's months that this month runs through.
  const [a, b] = [days[0], days[days.length - 1]];
  const [ha, hb] = [toHijri(a, adjust), toHijri(b, adjust)];
  const span = hijri
    ? a.m === b.m ? `${t(MONTHS[a.m - 1])} ${a.y}` : `${t(MONTHS[a.m - 1])}${a.y === b.y ? '' : ` ${a.y}`} – ${t(MONTHS[b.m - 1])} ${b.y}`
    : ha.m === hb.m ? `${t(HIJRI_MONTHS[ha.m - 1])} ${ha.y}` : `${t(HIJRI_MONTHS[ha.m - 1])} – ${t(HIJRI_MONTHS[hb.m - 1])} ${hb.y}`;
  const isNow = hijri ? y === h0.y && m === h0.m : y === today.y && m === today.m;
  return (
    <Page root={root} title={t('Calendar')} right={<IconBtn icon="sliders-horizontal" label={t('Move the Islamic date')} onPress={() => router.push('/settings/hijri')} style={root ? { marginEnd: -10 } : { marginEnd: 4 }} />}>
      <Chosen day={chosen} today={today} />
      <Box style={styles.sheet}>
        <View style={styles.month}>
          <IconBtn icon="caret-left" size={20} label={t('Month before')} onPress={() => go(-1)} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Txt kind="heading">{`${t((hijri ? HIJRI_MONTHS : MONTHS)[m - 1])} ${y}`}</Txt>
            <Txt kind="small" center>{span}</Txt>
          </View>
          <IconBtn icon="caret-right" size={20} label={t('Next month')} onPress={() => go(1)} />
        </View>
        <MonthGrid days={days}>
          {(d) => <Cell width={cell} day={d} h={toHijri(d, adjust)} hijri={hijri} isToday={dayKey(d) === todayKey} on={dayKey(d) === dayKey(chosen)} onPress={() => setPicked(dayKey(d))} />}
        </MonthGrid>
        <View style={styles.legend}>
          <View style={styles.sign}>
            <Svg width={16} height={20} aria-hidden><Path d={archPath(14, 18, 1, 1, 2)} fill={c.wall} stroke={c.dark ? c.gold : c.wall} /></Svg>
            <Txt kind="tiny">{t('Special day')}</Txt>
          </View>
          <View style={styles.sign}>
            <Svg width={10} height={10} aria-hidden><Circle cx={5} cy={5} r={3.2} fill="none" stroke={c.primary} strokeWidth={1.5} /></Svg>
            <Txt kind="tiny">{t('Good day to fast')}</Txt>
          </View>
          <View style={styles.sign}>
            <Svg width={10} height={10} aria-hidden><Circle cx={5} cy={5} r={4} fill={c.primary} /></Svg>
            <Txt kind="tiny">{t('You fasted')}</Txt>
          </View>
        </View>
      </Box>
      {(!isNow || (picked && picked !== todayKey)) && <Btn kind="soft" title={t('Back to today')} onPress={() => { setMonth(null); setPicked(null); }} style={{ marginTop: 14 }} />}
      <DayRows day={chosen} today={today} />
      <Ahead today={today} onPick={show} />
      <Section title={t('How it looks')}>
        <Card>
          <Choice label={t('Months')} value={by} onChange={(calendar) => { patch('look', { calendar }); setMonth(null); }} options={[{ id: 'hijri', label: t('Islamic months') }, { id: 'gregorian', label: t('Gregorian months') }]} />
          <WeekStart />
        </Card>
      </Section>
    </Page>
  );
}

function WeekStart() {
  const week = useApp((s) => s.look.week);
  return (
    <View style={{ marginTop: 6, gap: 8 }}>
      <Txt kind="small">{t('The week begins on')}</Txt>
      <Choice label={t('The week begins on')} value={String(week)} onChange={(x) => patch('look', { week: x === 'auto' ? 'auto' : +x })} options={[{ id: 'auto', label: t('As usual') }, { id: '6', label: t('Sat') }, { id: '0', label: t('Sun') }, { id: '1', label: t('Mon') }]} />
    </View>
  );
}

/** The day that was tapped, with the moon of that night. */
function Chosen({ day, today }: { day: Day; today: Day }) {
  const { c } = useTheme();
  const place = useApp((s) => s.place);
  const adjust = useApp(hijriAdjust);
  const h = toHijri(day, adjust);
  const keys = keyDaysOn(h);
  const fast = goodToFast(day, h)?.about;
  const phase = moonPhase(momentOf(day, 21 * 60, place?.tz ?? 'UTC'));
  return (
    <Wall height={170} style={styles.card}>
      <View style={{ flex: 1, gap: 3 }} accessibilityLiveRegion="polite">
        <Txt kind="small" color={c.gold} style={{ fontFamily: F.strong }}>{away(daysBetween(today, day))}</Txt>
        <Txt kind="heading" size={23} color={c.onWall}>{`${h.d} ${t(HIJRI_MONTHS[h.m - 1])}${rtl() ? ` ${h.y}` : ''}`}</Txt>
        {!rtl() && <Arabic size={20} line={1.6} color={c.onWallSoft} style={{ textAlign: side('left') }}>{`${HIJRI_MONTHS_AR[h.m - 1]} ${h.y}`}</Arabic>}
        <Txt kind="small" color={c.onWallSoft}>{longDate(day)}</Txt>
        {keys.map((k) => (
          <View key={k.name} style={{ marginTop: 6 }}>
            <Txt kind="strong" color={c.onWall}>{t(k.name)}</Txt>
            <Txt kind="small" color={c.onWallSoft}>{t(k.about)}</Txt>
          </View>
        ))}
        {!keys.length && fast ? <Txt kind="small" color={c.onWall} style={{ marginTop: 6 }}>{t(fast)}</Txt> : null}
      </View>
      <MoonWindow width={92} phase={phase} southern={(place?.lat ?? 0) < 0} />
    </Wall>
  );
}

function Cell({ width, day, h, hijri, isToday, on, onPress }: { width: number; day: Day; h: Hijri; hijri: boolean; isToday: boolean; on: boolean; onPress: () => void }) {
  const { c, fs } = useTheme();
  const fasted = useApp((s) => !!s.fasts[dayKey(day)]);
  const keys = keyDaysOn(h);
  const single = keys.some((k) => !k.to);
  const good = !!goodToFast(day, h);
  const fill = isToday ? c.primary : single ? c.wall : keys.length ? c.tint : 'transparent';
  const ink = isToday ? c.onPrimary : single ? c.gold : keys.length ? c.onTint : c.text;
  const edge = on ? (isToday || single ? c.gold : c.primary) : single && c.dark ? c.gold : 'none';
  const label = [`${h.d} ${t(HIJRI_MONTHS[h.m - 1])}`, longDate(day), ...keys.map((k) => t(k.name)), good && t('Good day to fast'), fasted && t('You fasted')].filter(Boolean).join(', ');
  return (
    <Press onPress={onPress} accessibilityLabel={label} accessibilityState={{ selected: on }} aria-pressed={on} style={[styles.day, { width }]}>
      <Svg width={width} height={54} style={StyleSheet.absoluteFill} aria-hidden>
        <Path d={archPath(width - 3, 51, 1.5, 1.5, 4)} fill={fill} stroke={edge} strokeWidth={1.8} />
      </Svg>
      <Txt kind="number" size={16} most={1.15} color={ink} style={{ marginTop: 10, lineHeight: fs(19, 1.15) }}>{hijri ? h.d : day.d}</Txt>
      <Txt kind="tiny" size={12} most={1.15} color={isToday || single || keys.length ? ink : c.soft} style={{ lineHeight: fs(14, 1.15) }}>{hijri ? day.d : h.d}</Txt>
      <View style={{ height: 7, marginTop: 1 }}>
        {(good || fasted) && <Svg width={7} height={7} aria-hidden><Circle cx={3.5} cy={3.5} r={2.5} fill={fasted ? ink : 'none'} stroke={isToday || single || keys.length ? ink : c.primary} strokeWidth={1.3} /></Svg>}
      </View>
    </Press>
  );
}

/** What can be done with the chosen day. */
function DayRows({ day, today }: { day: Day; today: Day }) {
  const names = useNames();
  const h24 = use24();
  const { now } = useToday();
  const key = dayKey(day);
  const fasted = useApp((s) => !!s.fasts[key]);
  const adjust = useApp(hijriAdjust);
  const past = daysBetween(day, today) >= 0;
  const times = now?.on(day);
  const text = (ms: number) => clockText(ms, now!.place.tz, h24).join(' ').trim();
  const more = keyDaysOn(toHijri(day, adjust)).flatMap((k) => (k.more ? [k.more] : []));
  if (!times && !past && !more.length) return null;
  return (
    <Box style={{ marginTop: 14 }}>
      {more.map(([title, go], i) => <Row key={go} first={i === 0} icon="steps" title={t(title)} onPress={() => router.push(go as '/')} />)}
      {times && <Row first={!more.length} icon="clock" title={t('Prayer times')} hint={`${names.fajr} ${text(times.fajr)} · ${names.maghrib} ${text(times.maghrib)}`} onPress={() => router.push('/times')} />}
      {past && !noFasting(toHijri(day, adjust)) && <Row first={!times && !more.length} icon="moon" title={t('I fasted this day')} right={<Toggle label={t('I fasted this day')} on={fasted} onChange={() => flipFast(key)} />} />}
      {past && <Row icon="list-checks" title={t('Prayers of this day')} onPress={() => router.push(`/log?day=${key}`)} />}
    </Box>
  );
}

function Ahead({ today, onPick }: { today: Day; onPick: (d: Day) => void }) {
  const adjust = useApp(hijriAdjust);
  const y = toHijri(today, adjust).y;
  const list = useMemo(
    () => [0, 1].flatMap((n) => KEY_DAYS.map((k) => ({ k, day: fromHijri({ y: y + n, m: k.m, d: k.d }, adjust) }))).map((x) => ({ ...x, left: daysBetween(today, x.day) })).filter((x) => x.left > 0).sort((a, b) => a.left - b.left).slice(0, KEY_DAYS.length),
    [today, y, adjust],
  );
  return (
    <Section box title={t('Special days ahead')} foot={t('Months begin with the new moon, so a day can still move. Follow the announcement where you live.')}>
      {list.map(({ k, day, left }, i) => <Row key={k.name} first={i === 0} arrow={false} lead={<Leaf day={day} />} title={t(k.name)} hint={`${t(WEEKDAYS[weekday(day)])}${day.y === today.y ? '' : ` · ${day.y}`}`} value={left === 1 ? t('Tomorrow') : t('{n} days', { n: left })} onPress={() => onPick(day)} />)}
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 },
  sheet: { marginTop: 14, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 14 },
  month: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  day: { height: 54, alignItems: 'center', marginVertical: 1 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 17, rowGap: 4, marginTop: 8 },
  sign: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { APP_NAME } from '../brand';
import { Reminding } from '../components/fasting';
import { Wall } from '../components/Lattice';
import { NoPlace } from '../components/NoPlace';
import { Scene } from '../components/Scene';
import { Box, IconBtn, Page, Row, Section, Txt } from '../components/ui';
import { t } from '../i18n';
import { longestWord, textWidth } from '../lib/fit.ts';
import { fromHijri, hijriMonthLength } from '../lib/hijri.ts';
import { addDays, clockText, dayKey, daysBetween, inWords, SHORT_DAYS, SHORT_MONTHS, weekday, type Day } from '../lib/time.ts';
import { shareText } from '../native/share';
import { useSize } from '../native/size';
import { dayText } from '../screens/Reminders';
import { FRIDAY, use24, useNames, useNow, type Now } from '../state/clock';
import { hijriAdjust, useApp } from '../state/store';
import { placeName } from '../lib/cities.ts';
import { useTheme } from '../theme';

/** Ramadan on one page: when eating ends and when it begins again, for every day of the month. */
export default function RamadanPage() {
  const now = useNow();
  return now ? <Month now={now} /> : <NoPlace title={t('Ramadan')} />;
}

const short = (d: Day) => `${t(SHORT_DAYS[weekday(d)])} ${d.d} ${t(SHORT_MONTHS[d.m - 1])}`;

function Month({ now }: { now: Now }) {
  const { c, fs } = useTheme();
  const { width } = useSize();
  const names = useNames();
  const h24 = use24();
  const adjust = useApp(hijriAdjust);
  const plan = useApp((s) => s.quran.plan);
  const [done, setDone] = useState(false);
  const { hijri, day: today } = now;
  const y = hijri.m > 9 ? hijri.y + 1 : hijri.y;
  const days = useMemo(() => {
    const first = fromHijri({ y, m: 9, d: 1 }, adjust);
    return Array.from({ length: hijriMonthLength(y, 9) }, (_, i) => addDays(first, i)).map((day) => ({ day, times: now.on(day) }));
  }, [y, adjust, now]);
  const left = daysBetween(today, days[0].day);
  const clock = (ms: number) => clockText(ms, now.place.tz, h24)[0];
  const whole = (ms: number) => clockText(ms, now.place.tz, h24).join(' ').trim();
  const share = async () => {
    const lines = days.map(({ day, times }, i) => `${i + 1}. ${short(day)}: ${clock(times.fajr)} – ${clock(times.maghrib)}`);
    const how = await shareText([`${t('Ramadan')} ${y}, ${placeName(now.place)}`, `${t('Suhoor ends')} – ${t('Iftar')}`, '', ...lines, '', APP_NAME].join('\n'));
    if (how === 'copied') {
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    }
  };
  const { fajr, maghrib } = now.today;
  const cell = (width - 72 - DATE) / 3;
  const heads = [t('Suhoor ends'), t('Iftar'), names.isha];
  const wide = cell >= fs(12.5, 1.4) * Math.max(...heads.map(longestWord)) + 4 && cell >= fs(16) * textWidth('00:00') + 6 && DATE >= fs(15) * 5.4;
  return (
    <Page title={t('Ramadan')} right={<IconBtn icon={done ? 'check' : 'share-network'} label={done ? t('Copied') : t('Share this month')} onPress={() => void share()} />}>
      <Wall height={170} style={styles.card}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt kind="heading" size={23} color={c.onWall}>{left > 1 ? t('In {n} days', { n: left }) : left === 1 ? t('It begins tomorrow') : t('Day {n} of Ramadan', { n: 1 - left })}</Txt>
          <Txt kind="small" color={c.onWallSoft}>
            {left > 0
              ? t('{first} to {last}', { first: dayText(days[0].day), last: dayText(days[days.length - 1].day) })
              : now.ms < fajr ? t('Eating ends at {time}, in {left}', { time: whole(fajr), left: inWords(fajr - now.ms) })
              : now.ms < maghrib ? t('Iftar at {time}, in {left}', { time: whole(maghrib), left: inWords(maghrib - now.ms) })
              : t('Tomorrow eating ends at {time}', { time: whole(now.tomorrow.fajr) })}
          </Txt>
        </View>
        <Scene scene="ramadan" width={76} edge />
      </Wall>
      <Box style={{ marginTop: 14 }}><Row first icon="book-open-text" title={t('Read the whole Quran')} hint={plan?.goal === 'ramadan' ? t('Your plan is ready') : t('About 4 pages after each prayer')} onPress={() => router.push('/khatm?goal=ramadan' as '/khatm')} /></Box>
      <Reminding ramadan />
      <Section box title={`${t('Timetable')}, ${placeName(now.place)}`}>
        {wide && (
          <View style={[styles.line, { minHeight: 44, borderTopWidth: 0, backgroundColor: c.hover }]} aria-hidden>
            <View style={{ width: DATE }} />
            {heads.map((x) => <Txt key={x} kind="tiny" center most={1.4} style={styles.cell}>{x}</Txt>)}
          </View>
        )}
        {days.map(({ day, times }, i) => {
          const key = dayKey(day);
          const isToday = key === now.key;
          const gone = key < now.key;
          const ink = isToday ? c.onTint : gone ? c.soft : c.text;
          const quiet = isToday ? c.onTint : c.soft;
          const said = `${t('Day {n} of Ramadan', { n: i + 1 })}, ${dayText(day)}. ${t('Suhoor ends')} ${whole(times.fajr)}, ${t('Iftar')} ${whole(times.maghrib)}, ${names.isha} ${whole(times.isha)}`;
          const date = (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Txt kind="number" size={17} color={ink} style={{ minWidth: fs(22) }}>{i + 1}</Txt>
              <Txt kind="small" color={weekday(day) === FRIDAY && !isToday ? c.primary : quiet}>{short(day)}</Txt>
            </View>
          );
          const box = [{ borderTopColor: c.line }, !wide && !i && { borderTopWidth: 0 }, isToday && { backgroundColor: c.tint }];
          return wide ? (
            <View key={key} accessible accessibilityLabel={said} style={[styles.line, ...box]}>
              <View style={{ width: DATE }}>{date}</View>
              <Txt kind="number" size={16} center color={ink} style={styles.cell}>{clock(times.fajr)}</Txt>
              <Txt kind="number" size={16} center color={ink} style={styles.cell}>{clock(times.maghrib)}</Txt>
              <Txt kind="number" size={16} center color={quiet} style={styles.cell}>{clock(times.isha)}</Txt>
            </View>
          ) : (
            <View key={key} accessible accessibilityLabel={said} style={[styles.block, ...box]}>
              {date}
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
                {[[t('Suhoor ends'), times.fajr], [t('Iftar'), times.maghrib], [names.isha, times.isha]].map(([what, at]) => (
                  <View key={what} style={{ flex: 1 }}>
                    <Txt kind="tiny" color={quiet}>{what}</Txt>
                    <Txt kind="number" size={17} color={ink}>{clock(at as number)}</Txt>
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </Section>
      <Section box title={t('Good to know')}>
        <Row first icon="moon" title={t('The first day follows the moon')} hint={t('If your mosque begins on another day, change the date here')} onPress={() => router.push('/settings/hijri')} />
        <Row icon="info" title={t('How to fast')} hint={t('Who may leave a fast, and what breaks it')} onPress={() => router.push('/guide/fasting' as '/')} />
        <Row icon="hands" title={t('Dua when you break your fast')} onPress={() => router.push('/dua/69')} />
        <Row icon="moon-stars" title={t('Dua for the Night of Decree')} onPress={() => router.push('/dua/201')} />
        <Row icon="hand-coins" title={t('Zakat al-Fitr')} hint={t('How much for your home')} onPress={() => router.push('/zakat')} />
      </Section>
    </Page>
  );
}

const DATE = 106;
const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 },
  line: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, minHeight: 48, paddingHorizontal: 16 },
  block: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 12, gap: 6 },
  cell: { flex: 1 },
});

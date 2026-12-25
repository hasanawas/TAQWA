import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { DayWindow } from '../components/Arch';
import { Icon } from '../components/Icon';
import { Btn, Page, Press, Progress, Row, Section, Stepper, Toggle, Txt } from '../components/ui';
import { count, t } from '../i18n';
import { goodDays, goodToFast } from '../lib/fasting.ts';
import { fromHijri, HIJRI_MONTHS, hijriMonthLength, isRamadan, noFasting, type Hijri } from '../lib/hijri.ts';
import { nameOf, repeatText, whenText } from '../lib/reminders.ts';
import { addDays, clockText, dayKey, daysBetween, inWords, type Day } from '../lib/time.ts';
import { askToNotify } from '../native/sync';
import { dayText } from '../screens/Reminders';
import { use24, useNames, useToday, type Now } from '../state/clock';
import { flipFast } from '../state/log';
import { editReminder, hijriAdjust, patch, useApp } from '../state/store';
import { useTheme } from '../theme';

export default function Fasting() {
  const { c } = useTheme();
  const { day, key, hijri, now } = useToday();
  const adjust = useApp(hijriAdjust);
  const fasts = useApp((s) => s.fasts);
  const good = useMemo(() => goodDays(day, adjust, 6), [day, adjust]);
  const ramadan = daysBetween(day, fromHijri({ y: hijri.m > 9 ? hijri.y + 1 : hijri.y, m: 9, d: 1 }, adjust));
  return (
    <Page title={t('Fasting')}>
      <TodayCard day={day} hijri={hijri} dateKey={key} now={now} />
      {(isRamadan(hijri) || hijri.m === 10) && <Ramadan y={hijri.y} today={key} />}
      {hijri.m === 10 && <Shawwal y={hijri.y} />}
      {!isRamadan(hijri) && (
        <Section title={t('Good days ahead')}>
          {ramadan > 0 && ramadan <= 60 && <Row first title={t('Ramadan')} hint={dayText(addDays(day, ramadan))} value={ramadan === 1 ? t('Tomorrow') : t('{n} days', { n: ramadan })} onPress={() => router.push('/calendar')} />}
          {good.map(({ day: d, h, good: g }, i) => {
            const left = daysBetween(day, d);
            const on = !!fasts[dayKey(d)];
            return <Row key={dayKey(d)} first={i === 0 && !(ramadan > 0 && ramadan <= 60)} title={dayText(d)} hint={`${g.name === 'Monday' || g.name === 'Thursday' ? '' : `${t(g.name)} · `}${h.d} ${t(HIJRI_MONTHS[h.m - 1])}`} right={<View style={styles.left}>{on && <Icon name="check" size={16} color={c.primary} />}<Txt kind="small">{left === 0 ? t('Today') : left === 1 ? t('Tomorrow') : t('{n} days', { n: left })}</Txt></View>} />;
          })}
        </Section>
      )}
      <Reminding />
      <Missed />
      <Section title={t('Good to know')}>
        <Row first icon="hands" title={t('Dua when you break your fast')} onPress={() => router.push('/dua/69')} />
        <Row icon="info" title={t('Who may leave a fast, and what breaks it')} onPress={() => router.push('/guide/fasting' as '/')} />
        <Row icon="calendar-dots" title={t('Days you fasted')} hint={t('Mark them in the calendar')} onPress={() => router.push('/calendar')} />
      </Section>
    </Page>
  );
}

function TodayCard({ day, hijri, dateKey, now }: { day: Day; hijri: Hijri; dateKey: string; now: Now | null }) {
  const { c } = useTheme();
  const names = useNames();
  const h24 = use24();
  const on = useApp((s) => !!s.fasts[dateKey]);
  const none = noFasting(hijri);
  const month = isRamadan(hijri);
  const good = goodToFast(day, hijri);
  const text = (ms: number) => clockText(ms, now!.place.tz, h24).join(' ').trim();
  const a = now?.today.fajr ?? 0;
  const b = now?.today.maghrib ?? 0;
  const ms = now?.ms ?? 0;
  const line = !now ? '' : !month && !on ? t('A fast today is from {a} to {b}', { a: text(a), b: text(b) }) : ms < a ? t('Eating ends at {time}, in {left}', { time: text(a), left: inWords(a - ms) }) : ms < b ? t('Iftar at {time}, in {left}', { time: text(b), left: inWords(b - ms) }) : t('The fast ended at {time}', { time: text(b) });
  return (
    <View style={[styles.card, { backgroundColor: c.wall }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt kind="heading" size={23} color={c.onWall}>{month ? t('Day {n} of Ramadan', { n: hijri.d }) : on ? t('You are fasting today') : none ? t('No fasting today') : good ? t('A good day to fast') : t('Today')}</Txt>
          <Txt kind="small" color={c.onWallSoft}>{none ? t('Today is a day of eating, drinking and remembering Allah.') : month || on || !good ? line || t('Choose your place to see when the fast begins and ends.') : t(good.about)}</Txt>
        </View>
        <DayWindow share={on ? Math.min(1, Math.max(0.12, (ms - a) / (b - a || 1))) : 0} today={on} size={74} />
      </View>
      {!none && now && (month || on) && (
        <View style={{ gap: 6, marginTop: 16 }}>
          <Progress value={(ms - a) / (b - a)} color={c.gold} track={c.dark ? '#FFFFFF1F' : '#FFFFFF2B'} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt kind="tiny" color={c.onWallSoft}>{`${names.fajr} ${text(a)}`}</Txt>
            <Txt kind="tiny" color={c.onWallSoft}>{`${names.maghrib} ${text(b)}`}</Txt>
          </View>
        </View>
      )}
      {!none && <Btn kind={on ? 'wall' : 'gold'} icon={on ? 'check' : undefined} title={on ? t('Marked as fasting. Tap to undo') : t('I am fasting today')} onPress={() => flipFast(dateKey)} style={{ marginTop: 16, backgroundColor: on ? c.wallRaised : c.gold }} />}
    </View>
  );
}

/** The days of Ramadan as windows. A tap fills one. */
function Ramadan({ y, today }: { y: number; today: string }) {
  const { c } = useTheme();
  const adjust = useApp(hijriAdjust);
  const fasts = useApp((s) => s.fasts);
  const days = Array.from({ length: hijriMonthLength(y, 9) }, (_, i) => dayKey(fromHijri({ y, m: 9, d: i + 1 }, adjust)));
  const come = days.filter((d) => d <= today);
  const done = come.filter((d) => fasts[d]).length;
  return (
    <Section title={t('Your Ramadan')}>
      <View style={[styles.windows, { backgroundColor: c.wall }]}>
        {days.map((d, i) => (
          <Press key={d} disabled={d > today} accessibilityRole="checkbox" accessibilityLabel={t('Day {n} of Ramadan', { n: i + 1 })} accessibilityState={{ checked: !!fasts[d] }} aria-checked={!!fasts[d]} onPress={() => flipFast(d)} style={styles.window}>
            <DayWindow share={fasts[d] ? 1 : 0} today={d === today} size={38} />
            <Txt kind="tiny" most={1.3} color={d === today ? c.gold : c.onWallSoft} style={{ lineHeight: undefined }}>{i + 1}</Txt>
          </Press>
        ))}
      </View>
      <Txt kind="small" style={{ marginTop: 10 }}>{t('{done} of {all} days fasted so far. Tap a day to fill its window.', { done, all: come.length })}</Txt>
    </Section>
  );
}

function Shawwal({ y }: { y: number }) {
  const adjust = useApp(hijriAdjust);
  const fasts = useApp((s) => s.fasts);
  const done = Array.from({ length: hijriMonthLength(y, 10) }, (_, i) => dayKey(fromHijri({ y, m: 10, d: i + 1 }, adjust))).filter((d) => fasts[d]).length;
  return (
    <Section title={t('Six days of Shawwal')}>
      <Txt kind="small" style={{ marginBottom: 10 }}>{t('Fasting Ramadan and then six days of Shawwal is like fasting the whole year (Sahih Muslim 1164). They can be any days after Eid.')}</Txt>
      <Progress value={done / 6} />
      <Txt kind="small" style={{ marginTop: 8 }}>{done >= 6 ? t('All six done') : t('{n} of 6 done', { n: done })}</Txt>
    </Section>
  );
}

function Reminding() {
  const names = useNames();
  const h24 = use24();
  const all = useApp((s) => s.reminders);
  return (
    <Section title={t('Remind me')}>
      {all.filter((r) => r.group === 'fasting').map((r, i) => (
        <Row key={r.id} first={i === 0} title={t(nameOf(r, names))} hint={`${repeatText(r.repeat, r.dayBefore)}, ${whenText(r.when, names, h24).toLowerCase().replace(/\b(fajr|maghrib|isha)\b/g, (x) => names[x as 'fajr'])}`} onPress={() => router.push(`/reminder/${r.id}`)} right={<Toggle label={t(nameOf(r, names))} on={r.on} onChange={(on) => { editReminder(r.id, { on }); if (on) void askToNotify(); }} />} />
      ))}
    </Section>
  );
}

function Missed() {
  const n = useApp((s) => s.makeUp.fast);
  return (
    <Section title={t('Fasts to make up')}>
      <Row first title={n ? count(n, '1 day', '{n} days') : t('None')} hint={t('Days of Ramadan you missed')} right={<Stepper label={t('Fasts to make up')} value={n} min={0} max={9999} onChange={(fast) => patch('makeUp', { fast })} />} />
      <Txt kind="small">{t('Take one off each time you have made one up. Someone who can never fast because of age or a lasting illness feeds a poor person for each day instead (Quran 2:184).')}</Txt>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 20, marginTop: 6 },
  windows: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 24, paddingHorizontal: 10, paddingVertical: 12 },
  window: { width: '14.28%', alignItems: 'center', minHeight: 58, justifyContent: 'center' },
  left: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});

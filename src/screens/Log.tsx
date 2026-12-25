import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DayWindow, Door } from '../components/Arch';
import { Icon } from '../components/Icon';
import { MonthGrid } from '../components/MonthGrid';
import { Btn, Chip, IconBtn, Note, Page, Press, Row, Section, Sheet, Stepper, Toggle, Txt } from '../components/ui';
import { count, t } from '../i18n';
import { noFasting, toHijri } from '../lib/hijri.ts';
import { prayerName, PRAYERS, type Prayer } from '../lib/prayer.ts';
import { SUNNAH, sunnahTitle } from '../lib/sunnah.ts';
import { dayKey, daysBetween, daysInMonth, MONTHS, parseKey, weekday, type Day } from '../lib/time.ts';
import { FRIDAY, useNames, useToday } from '../state/clock';
import { addMakeUp, endRest, flipFast, flipRest, markPrayer, startRest } from '../state/log';
import { hijriAdjust, isRest, patch, set, toggleSunnah, useApp, type Mark } from '../state/store';
import { F, useTheme } from '../theme';
import { dayText } from './Reminders';

const MARKS: { id: Mark; label: string }[] = [
  { id: 'done', label: 'On time' },
  { id: 'jamaah', label: "Jama'ah" },
  { id: 'late', label: 'Late' },
  { id: 'missed', label: 'Missed' },
];

export function Log({ root }: { root?: boolean }) {
  const { day } = useLocalSearchParams<{ day?: string }>();
  return <Months key={day} asked={day} root={root} />;
}

function Months({ asked, root }: { asked?: string; root?: boolean }) {
  const { c } = useTheme();
  const { day: today, key: todayKey } = useToday();
  const log = useApp((s) => s.log);
  const rest = useApp((s) => s.rest);
  const restFrom = useApp((s) => s.restFrom);
  const [open, setOpen] = useState<string | null>(asked && /^\d{4}-\d\d-\d\d$/.test(asked) && asked <= todayKey ? asked : null);
  const [month, setMonth] = useState(() => (open ? parseKey(open) : today));
  const { y, m } = month;
  const days = useMemo(() => Array.from({ length: daysInMonth(y, m) }, (_, i): Day => ({ y, m, d: i + 1 })), [y, m]);
  const go = (n: number) => {
    const i = y * 12 + (m - 1) + n;
    setMonth({ y: Math.floor(i / 12), m: (i % 12) + 1, d: 1 });
  };
  const marks = days.flatMap((d) => Object.values(log[dayKey(d)] ?? {}));
  const prayed = marks.filter((x) => x !== 'missed').length;
  const jamaah = marks.filter((x) => x === 'jamaah').length;
  const last = y > today.y || (y === today.y && m >= today.m);
  return (
    <Page root={root} title={t('Prayer log')}>
      <View style={[styles.card, { backgroundColor: c.wall }]}>
        <View style={styles.month}>
          <IconBtn icon="caret-left" size={20} color={c.onWall} label={t('Month before')} onPress={() => go(-1)} />
          <Txt kind="heading" center color={c.onWall} style={{ flex: 1 }}>{`${t(MONTHS[m - 1])} ${y}`}</Txt>
          <View style={{ opacity: last ? 0.25 : 1 }}><IconBtn icon="caret-right" size={20} color={c.onWall} label={t('Next month')} onPress={() => !last && go(1)} /></View>
        </View>
        <MonthGrid days={days} color={c.onWallSoft}>
          {(d) => {
            const key = dayKey(d);
            const n = PRAYERS.filter((p) => log[key]?.[p] && log[key]?.[p] !== 'missed').length;
            const off = isRest({ rest, restFrom }, key) && key <= todayKey;
            return (
              <Press disabled={key > todayKey} onPress={() => setOpen(key)} accessibilityLabel={`${dayText(d)}, ${off ? t('rest day') : t('{n} of 5 prayed', { n })}`} style={styles.day}>
                <DayWindow share={n / 5} today={key === todayKey} size={44} rest={off} />
                <Txt kind="tiny" most={1.4} color={key === todayKey ? c.gold : c.onWallSoft} style={{ lineHeight: undefined }}>{d.d}</Txt>
              </Press>
            );
          }}
        </MonthGrid>
      </View>
      <Txt kind="small" style={{ marginTop: 12 }}>
        {prayed ? `${count(prayed, 'You marked one prayer this month', 'You marked {n} prayers this month')}${jamaah ? `, ${count(jamaah, "one with jama'ah", "{n} with jama'ah")}` : ''}. ${t('Tap a day to change it.')}` : t('Each window fills as you mark your prayers. Tap a day to fill it in.')}
      </Txt>
      <Txt kind="small" style={{ marginTop: 4 }}>{t('This is only for you. It stays on your phone.')}</Txt>
      <MakeUp />
      <Rest today={todayKey} />
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? (open === todayKey ? t('Today') : dayText(parseKey(open))) : ''}>
        {open && <DaySheet date={open} />}
      </Sheet>
    </Page>
  );
}

/** Everything about one day: the five prayers, the voluntary ones, fasting and rest. */
export function DaySheet({ date }: { date: string }) {
  const { c } = useTheme();
  const names = useNames();
  const { now, key: todayKey } = useToday();
  const day = parseKey(date);
  const friday = weekday(day) === FRIDAY;
  const marks = useApp((s) => s.log[date]);
  const sunnah = useApp((s) => s.sunnah[date]);
  const fasted = useApp((s) => !!s.fasts[date]);
  const resting = useApp((s) => isRest(s, date));
  const open = useApp((s) => !!s.restFrom && date >= s.restFrom);
  const adjust = useApp(hijriAdjust);
  const come = (p: Prayer) => date < todayKey || !now || now.ms >= now.today[p];
  return (
    <>
      {!resting && (
        <>
          <View style={styles.line} aria-hidden>
            <View style={{ flex: 1 }} />
            {MARKS.map((x) => <Txt key={x.id} kind="tiny" center style={{ width: 54 }}>{t(x.label)}</Txt>)}
          </View>
          {PRAYERS.map((p) => {
            const name = prayerName(names, p, day);
            return (
              <View key={p} accessibilityRole="radiogroup" accessibilityLabel={name} style={[styles.line, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line, opacity: come(p) ? 1 : 0.4 }]}>
                <Txt style={{ flex: 1, fontFamily: F.medium }}>{name}</Txt>
                {MARKS.map((x) => {
                  const on = marks?.[p] === x.id;
                  return (
                    <Press key={x.id} disabled={!come(p)} accessibilityRole="radio" accessibilityLabel={`${name}, ${t(x.label)}`} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => markPrayer(date, p, on ? undefined : x.id)} style={styles.mark}>
                      <View style={[styles.spot, on && { backgroundColor: c.tint }]}>
                        <View style={{ opacity: on ? 1 : 0.38 }}><Door size={34} mark={x.id} /></View>
                      </View>
                    </Press>
                  );
                })}
              </View>
            );
          })}
          <Section title={t('Voluntary prayers')} style={{ marginTop: 18 }}>
            <View style={styles.chips}>
              {SUNNAH.filter((s) => (friday ? s.prayer !== 'dhuhr' : s.id !== 'sunnah-jumuah')).map((s) => <Chip key={s.id} label={sunnahTitle({ ...s, title: t(s.title) }, names)} on={!!sunnah?.includes(s.id)} onPress={() => toggleSunnah(date, s.id)} />)}
            </View>
          </Section>
        </>
      )}
      <View style={{ marginTop: 12 }}>
        {!resting && !noFasting(toHijri(day, adjust)) && <Row first icon="moon" title={t('I fasted this day')} right={<Toggle label={t('I fasted this day')} on={fasted} onChange={() => flipFast(date)} />} />}
        {!open && <Row first={resting} icon="bed" title={t('Rest day')} hint={t('A day without prayer, during your period or after giving birth')} right={<Toggle label={t('Rest day')} on={resting} onChange={() => flipRest(date)} />} />}
        {open && <Txt kind="small">{t('This is one of your rest days. You can end them on the page of the prayer log.')}</Txt>}
      </View>
    </>
  );
}

function MakeUp() {
  const { c } = useTheme();
  const names = useNames();
  const makeUp = useApp((s) => s.makeUp);
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  const all = PRAYERS.reduce((n, p) => n + makeUp[p], 0);
  return (
    <Section title={t('To make up')}>
      {!all && !show ? (
        <>
          <Txt kind="small">{t('Prayers you mark as missed are counted here, so you can pray them later.')}</Txt>
          <Row first icon="plus" title={t('Add prayers from before')} onPress={() => setShow(true)} />
        </>
      ) : (
        <>
          <Txt kind="small">{all ? `${count(all, 'One prayer', '{n} prayers')}. ${t('Take one off each time you have made one up.')}` : t('Nothing to make up.')}</Txt>
          {PRAYERS.map((p, i) => (
            <Row key={p} first={i === 0} title={names[p]} right={<Stepper label={names[p]} value={makeUp[p]} min={0} max={99999} onChange={(n) => patch('makeUp', { [p]: n })} />} />
          ))}
          <Row icon="calendar-blank" title={t('Work it out for me')} hint={t('For weeks, months or years of prayers')} onPress={() => setOpen(true)} />
          <Txt kind="small" color={c.soft} style={{ marginTop: 8 }}>{t('The four schools say every missed prayer is made up, also one left on purpose. Some scholars say that prayers left on purpose cannot be made up, and that one repents and prays more voluntary prayers instead. Ask someone of knowledge about your own case.')}</Txt>
        </>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Work it out')}><WorkOut onDone={() => setOpen(false)} /></Sheet>
    </Section>
  );
}

function WorkOut({ onDone }: { onDone: () => void }) {
  const [time, setTime] = useState({ years: 0, months: 0, days: 0 });
  const [off, setOff] = useState(0);
  const whole = Math.round(time.years * 354.37 + time.months * 29.53 + time.days);
  // Days without prayer each month are not made up.
  const n = Math.max(0, Math.round(whole - (whole / 29.53) * off));
  const line = (k: 'years' | 'months' | 'days', label: string, max: number, first?: boolean) => (
    <Row first={first} title={label} right={<Stepper label={label} value={time[k]} min={0} max={max} onChange={(x) => setTime({ ...time, [k]: x })} />} />
  );
  return (
    <>
      <Txt kind="small">{t('How long did you not pray? A good guess is enough.')}</Txt>
      {line('years', t('Islamic years'), 80, true)}
      {line('months', t('Months'), 11)}
      {line('days', t('Days'), 29)}
      <Row title={t('Days off each month')} hint={t('For periods. These are not made up')} right={<Stepper label={t('Days off each month')} value={off} min={0} max={15} onChange={setOff} />} />
      <Txt kind="strong" center style={{ marginVertical: 14 }}>{n ? t('{n} of each prayer', { n }) : t('Nothing yet')}</Txt>
      <Btn title={t('Add them to my list')} disabled={!n} onPress={() => { addMakeUp(Object.fromEntries(PRAYERS.map((p) => [p, n]))); onDone(); }} />
      <Note icon="lightbulb">{t('Many people pray one missed prayer after each prayer of the day. That is a whole day made up every day.')}</Note>
    </>
  );
}

function Rest({ today }: { today: string }) {
  const { c } = useTheme();
  const from = useApp((s) => s.restFrom);
  const quiet = useApp((s) => s.restQuiet);
  const [open, setOpen] = useState(false);
  const [fasts, setFasts] = useState(0);
  const n = from ? daysBetween(parseKey(from), parseKey(today)) + 1 : 0;
  const end = () => {
    const missed = endRest(today);
    setFasts(missed);
    if (!missed) setOpen(false);
  };
  return (
    <Section>
      <Row first icon="bed" title={t('Rest days')} hint={from ? t('Day {n}, since {day}', { n, day: dayText(parseKey(from)) }) : t('For women, on days without prayer')} onPress={() => { setFasts(0); setOpen(true); }} />
      <Row icon="steps" title={t('How to pray')} onPress={() => router.push('/guide')} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Rest days')}>
        {fasts ? (
          <View style={{ gap: 14 }}>
            <Txt>{count(fasts, 'One of these days was in Ramadan. That fast is made up later. The prayers are not.', '{n} of these days were in Ramadan. Those fasts are made up later. The prayers are not.')}</Txt>
            <Btn title={count(fasts, 'Add one fast to my list', 'Add {n} fasts to my list')} onPress={() => { addMakeUp({ fast: fasts }); setOpen(false); }} />
            <Btn kind="plain" title={t('Not now')} onPress={() => setOpen(false)} />
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            <Txt>{t('During your period and after giving birth you do not pray, and those prayers are not made up. The windows of these days get a dotted line and count as neither prayed nor missed.')}</Txt>
            <Row first title={t('Quiet prayer reminders')} hint={t('Other reminders still ring')} right={<Toggle label={t('Quiet prayer reminders')} on={quiet} onChange={(restQuiet) => set({ restQuiet })} />} />
            {from ? <Btn title={t('I pray again from today')} onPress={end} /> : <Btn title={t('Start today')} onPress={() => { startRest(today); setOpen(false); }} />}
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Icon name="heart" size={18} color={c.soft} />
              <Txt kind="small" style={{ flex: 1 }}>{t('Dhikr, dua and salawat are open to you every day.')}</Txt>
            </View>
          </View>
        )}
      </Sheet>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 14, marginTop: 6 },
  month: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  day: { alignItems: 'center', paddingTop: 5, paddingBottom: 3, minWidth: 40 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 32 },
  mark: { width: 54, height: 60, alignItems: 'center', justifyContent: 'center' },
  spot: { width: 48, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

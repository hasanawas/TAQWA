import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { Door } from '../../components/Arch';
import { FlightSky, SeatDial } from '../../components/flight';
import { open } from '../../components/guide';
import { Wall } from '../../components/Lattice';
import { Box, Card, Choice, Divider, IconBtn, Note, Page, Press, Row, Section, Stepper, Toggle, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { placeName } from '../../lib/cities.ts';
import { hourOf, qiblaInSeat, type Flight, type OnBoard } from '../../lib/flight.ts';
import { clockAt, clockText, dayKey, inWords, MIN, SHORT_DAYS, weekday } from '../../lib/time.ts';
import { useSize } from '../../native/size';
import { askToNotify, RINGS } from '../../native/sync';
import { use24, useMinutes, useNames } from '../../state/clock';
import { journeyOf, keepFlight, sideText } from '../../state/flight';
import { get, useApp } from '../../state/store';
import { F, useTheme } from '../../theme';

export default function FlightPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const f = useApp((s) => s.flights.find((x) => x.id === id));
  return f ? <View style={{ flex: 1 }}><Shown key={f.id} f={f} /></View> : <Redirect href="/flight" />;
}

/** A time of under this many minutes is easily missed. */
const SHORT = 20;
const JUMP = 15 * MIN;

/** The prayers on one flight. */
function Shown({ f }: { f: Flight }) {
  const { c } = useTheme();
  const names = useNames();
  const h24 = use24();
  const now = useMinutes();
  const width = useSize().width - 40 - 36;
  // The times change with these parts of the settings.
  useApp((s) => s.calc);
  useApp((s) => s.place);
  useApp((s) => s.hijri);
  const { trip, plan, at } = journeyOf(get(), f);
  const { off, on } = trip;
  const flying = now > off && now < on;
  const [zone, setZone] = useState<'from' | 'to'>('from');
  const scroll = useRef<ScrollViewInstance>(null);
  const aboard = plan.prayers.filter((p) => p.from > off);
  // Kept as the time since departure, so that it stays when the plane is late. Null follows the clock.
  const [chosen, setChosen] = useState<number | null>(null);
  const moment = chosen !== null ? Math.min(on, Math.max(off, off + chosen)) : flying ? now : (aboard[0]?.from ?? (off + on) / 2);
  const spot = at(moment);
  const degrees = qiblaInSeat(spot);
  const reached = plan.prayers.filter((p) => p.from <= moment + 30_000 && p.until > moment).at(-1);
  const begins = aboard.some((p) => Math.abs(p.from - moment) < MIN);

  const show = (ms: number, { tz } = f[zone]) => {
    const day = clockAt(ms, tz);
    const time = clockText(ms, tz, h24).join(' ').trim();
    return dayKey(day) === f.day ? time : `${t(SHORT_DAYS[weekday(day)])} ${time}`;
  };
  const go = (ms: number) => setChosen(Math.min(on, Math.max(off, ms)) - off);

  const advice = (p: OnBoard): string[] => {
    const words = { from: show(p.from), until: show(p.until) };
    const minutes = Math.round((p.until - p.from) / MIN);
    return [
      p.when === 'before' ? t('Pray before you board. Its time ends at {until}.', words)
      : p.when === 'either' ? t('Pray before you leave or after you land. Its time ends at {until}.', words)
      : p.when === 'gate' ? t('It begins at {from}, close to departure. Pray at the gate if you can, or on board before {until}.', words)
      : p.when === 'after' ? t('It begins on board at {from}. You can also pray after you land, until {until}.', words)
      : t('Pray on board, between {from} and {until}.', words),
      ...(p.when === 'board' && minutes < SHORT ? [t('Its time is very short up there, about {n} min. Be ready before it begins.', { n: Math.max(1, minutes) })] : []),
      ...(p.join ? [p.join.when === 'after' ? t('Or pray it together with {prayer} after you land. Hanafis join prayers only during Hajj.', { prayer: names[p.join.with] }) : t('Or pray it together with {prayer} before you fly, once you have left your town. Hanafis join prayers only during Hajj.', { prayer: names[p.join.with] })] : []),
    ];
  };

  return (
    <Page title={t('{from} to {to}', { from: placeName(f.from), to: placeName(f.to) })} scrollRef={scroll} right={<IconBtn icon="pencil-simple" label={t('Change the flight')} onPress={() => router.push(`/flight/edit?id=${f.id}`)} style={{ marginEnd: 4 }} />}>
      <Wall height={150} style={styles.wall}>
        <FlightSky width={width} off={off} on={on} at={at} moment={moment} lights={aboard.map((p) => p.from)} from={`${f.from.code} ${show(off, f.from)}`} to={`${f.to.code} ${show(on, f.to)}`} onMoment={go} />
        <View style={styles.time}>
          <IconBtn icon="minus" color={c.onWall} label={t('{n} minutes earlier', { n: 15 })} onPress={() => go(moment - JUMP)} />
          <View style={{ flex: 1, alignItems: 'center' }} accessibilityLiveRegion="polite">
            <Txt kind="heading" center color={c.onWall}>{chosen === null && flying ? t('Now, {time}', { time: show(moment) }) : show(moment)}</Txt>
            <Txt kind="small" center color={c.onWallSoft}>{[reached && (begins ? t('{prayer} begins', { prayer: names[reached.key] }) : t('Time of {prayer}', { prayer: names[reached.key] })), t('{time} after departure', { time: inWords(moment - off) })].filter(Boolean).join(' · ')}</Txt>
          </View>
          <IconBtn icon="plus" color={c.onWall} label={t('{n} minutes later', { n: 15 })} onPress={() => go(moment + JUMP)} />
        </View>
        <View style={styles.seat}>
          <SeatDial size={132} degrees={degrees} />
          <View style={{ flex: 1, minWidth: 120, gap: 3 }}>
            <Txt kind="small" color={c.onWallSoft}>{t('Qibla from your seat')}</Txt>
            <Txt kind="heading" color={c.gold}>{sideText(spot)}</Txt>
            <Txt kind="small" color={c.onWallSoft}>{t("At {n} o'clock, when the nose of the plane is 12", { n: hourOf(degrees) })}</Txt>
          </View>
        </View>
        {flying && chosen !== null && <Press onPress={() => setChosen(null)} style={styles.back}><Txt kind="strong" color={c.gold}>{t('Back to now')}</Txt></Press>}
      </Wall>

      {plan.polar && <Note icon="warning-circle">{t('This flight goes so far north or south that the sun does not rise or set as usual. The times there are an estimate. Ask someone of knowledge before you fly.')}</Note>}

      <Section title={t('Your prayers')}>
        <Choice label={t('Whose clock')} options={[{ id: 'from', label: t('Time in {place}', { place: placeName(f.from) }) }, { id: 'to', label: t('Time in {place}', { place: placeName(f.to) }) }]} value={zone} onChange={setZone} style={{ marginBottom: 12 }} />
        <Box>
          {plan.prayers.map((p, i) => {
            const [main, ...rest] = advice(p);
            const inside = p.from > off;
            const body = (
              <>
                <Door size={38} open={p === reached} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt kind="heading">{names[p.key]}</Txt>
                  <Txt>{main}</Txt>
                  {rest.map((x) => <Txt key={x} kind="small">{x}</Txt>)}
                  {inside && <Txt kind="small" color={c.primary} style={{ fontFamily: F.strong }}>{t('Qibla: {side}', { side: sideText(at(p.from)) })}</Txt>}
                </View>
              </>
            );
            const line = i > 0 && <Divider start={60} />;
            return inside ? <Press key={p.from} feel="row" onPress={() => { go(p.from); scroll.current?.scrollTo({ y: 0, animated: true }); }} style={styles.prayer}>{line}{body}</Press> : <View key={p.from} style={styles.prayer}>{line}{body}</View>;
          })}
        </Box>
        {plan.next && <Txt kind="small" style={{ marginTop: 10 }}>{t('After landing, the next prayer is {prayer}: {time}, the time in {place}.', { prayer: names[plan.next.key], time: show(plan.next.from, f.to), place: placeName(f.to) })}</Txt>}
      </Section>

      <Section box title={t('For this flight')}>
        <Row first title={t('The plane is late')} hint={t('All times move along')} right={<Stepper label={t('The plane is late')} value={f.late} min={0} max={720} step={f.late >= 60 ? 15 : 5} show={(n) => t('{n} min', { n })} onChange={(late) => keepFlight({ ...f, late })} />} />
        {RINGS && <Row title={t('Ring when a prayer begins on board')} hint={t('Your usual prayer reminders are quiet during the flight then')} right={<Toggle label={t('Ring when a prayer begins on board')} on={f.ring} onChange={(ring) => { keepFlight({ ...f, ring }); if (ring) void askToNotify(); }} />} />}
      </Section>

      <Section title={t('Good to know')}>
        <Card>
          <Txt kind="small">{t('The times are worked out for the shortest way between the two airports at a height of 11 km. Your plane may fly another way, so they can be off by some minutes, and more on a long flight. What you see from the window counts.')}</Txt>
          <Txt kind="small">{t('Maghrib begins when you see the sun go down from the plane. Up there, that is later than on the ground below. If you are fasting, break your fast then.')}</Txt>
        </Card>
        <Box style={{ marginTop: 14 }}>
          <Row first icon="steps" title={t('How to pray on a plane')} onPress={() => open('/guide/travel')} />
          <Row icon="hands" title={t('Dua for a journey')} onPress={() => open('/dua/97')} />
        </Box>
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  wall: { padding: 18, marginTop: 6, gap: 14 },
  time: { flexDirection: 'row', alignItems: 'center' },
  seat: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  back: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  prayer: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, paddingVertical: 16 },
});

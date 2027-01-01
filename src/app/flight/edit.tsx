import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { AirportFinder } from '../../components/flight';
import { DatePick } from '../../components/MonthGrid';
import { TimeButton } from '../../components/time';
import { Box, Btn, goBack, Note, Page, Row, Sheet, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import { placeName } from '../../lib/cities.ts';
import { tripOf, type Airport, type Flight } from '../../lib/flight.ts';
import { dayKey, inWords, MONTHS, parseKey } from '../../lib/time.ts';
import { useToday } from '../../state/clock';
import { dropFlight, keepFlight } from '../../state/flight';
import { get } from '../../state/store';

type Draft = Omit<Flight, 'from' | 'to'> & { from?: Airport; to?: Airport };

/** Everything that is on a ticket: two airports, the date and two times. */
export default function EditFlight() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { key: today } = useToday();
  const [old] = useState(() => get().flights.find((f) => f.id === id));
  const [f, setF] = useState<Draft>(() => old ?? { id: `f${Date.now().toString(36)}`, day: today, leave: 9 * 60, arrive: 12 * 60, late: 0, ring: false });
  const [panel, setPanel] = useState<'from' | 'to' | 'day' | null>(null);
  const change = (x: Partial<Draft>) => setF((was) => ({ ...was, ...x }));
  const { y, m, d } = parseKey(f.day);
  const { from, to } = f;
  const ready = from && to && from.code !== to.code ? ({ ...f, from, to } satisfies Flight) : null;
  const trip = ready && tripOf(ready);
  const save = () => {
    if (!ready) return;
    keepFlight(ready);
    if (old) goBack();
    else router.replace(`/flight/view?id=${ready.id}`);
  };
  const remove = () => {
    dropFlight(f.id);
    router.dismissTo('/flight');
  };
  const nameOf = (a?: Airport) => (a ? `${placeName(a)}, ${a.code}` : t('Choose an airport'));
  const arrival = !trip ? '' : trip.later === 0 ? t('on the same day') : trip.later < 0 ? t('on the day before') : count(trip.later, 'on the next day', '{n} days later');
  return (
    <Page title={old ? t('Change the flight') : t('Add a flight')} footer={<Btn title={t('Save')} disabled={!ready} onPress={save} />}>
      <Box style={{ marginTop: 6 }}>
        <Row first icon="airplane-tilt" title={t('From')} hint={nameOf(from)} onPress={() => setPanel('from')} />
        <Row icon="map-pin" title={t('To')} hint={nameOf(to)} onPress={() => setPanel('to')} />
        <Row icon="calendar-blank" title={t('Date of departure')} hint={`${d}\u00a0${t(MONTHS[m - 1])} ${y}`} onPress={() => setPanel('day')} />
        <Row icon="clock" title={t('Leaves at')} hint={from ? t('Time in {place}', { place: placeName(from) }) : t('As on your ticket')} right={<TimeButton title={t('Leaves at')} minutes={f.leave} onChange={(leave) => change({ leave })} />} />
        <Row icon="clock" title={t('Lands at')} hint={to ? t('Time in {place}', { place: placeName(to) }) : t('As on your ticket')} right={<TimeButton title={t('Lands at')} minutes={f.arrive} onChange={(arrive) => change({ arrive })} />} />
      </Box>
      {from && to && from.code === to.code && <Note icon="warning-circle">{t('Choose two different airports.')}</Note>}
      {trip && (trip.likely
        ? <Txt style={{ marginTop: 14 }}>{t('The flight takes {time} and lands {when}.', { time: inWords(trip.on - trip.off), when: arrival })}</Txt>
        : <Note icon="warning-circle">{t('That would take {time} for {km} km. Please check the two times. Enter each flight by itself if you change planes.', { time: inWords(trip.on - trip.off), km: Math.round(trip.km).toLocaleString('en') })}</Note>)}
      <Txt kind="small" style={{ marginTop: 14 }}>{t('Your flights stay on your phone.')}</Txt>
      {old && <Btn kind="danger" icon="trash" title={t('Delete this flight')} onPress={remove} style={{ marginTop: 18 }} />}

      <Sheet open={panel === 'from' || panel === 'to'} onClose={() => setPanel(null)} title={panel === 'to' ? t('To') : t('From')}>
        <AirportFinder key={panel} near={panel === 'from'} onPick={(a) => { change(panel === 'to' ? { to: a } : { from: a }); setPanel(null); }} />
      </Sheet>
      <Sheet open={panel === 'day'} onClose={() => setPanel(null)} title={t('Date of departure')}>
        <DatePick value={parseKey(f.day)} onChange={(day) => { change({ day: dayKey(day) }); setPanel(null); }} />
      </Sheet>
    </Page>
  );
}

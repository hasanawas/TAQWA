import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { open } from '../../components/guide';
import { Lattice } from '../../components/Lattice';
import { Scene } from '../../components/Scene';
import { Btn, Page, Row, Section, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { placeName } from '../../lib/cities.ts';
import type { Flight } from '../../lib/flight.ts';
import { clockText, HOUR, MONTHS, parseKey } from '../../lib/time.ts';
import { use24, useMinutes } from '../../state/clock';
import { tripOfFlight } from '../../state/flight';
import { useApp } from '../../state/store';
import { useTheme } from '../../theme';

/** The flights somebody entered. */
export default function Flights() {
  const flights = useApp((s) => s.flights);
  const now = useMinutes();
  const h24 = use24();
  const { c } = useTheme();
  const sorted = [...flights].sort((a, b) => tripOfFlight(a).off - tripOfFlight(b).off);
  const over = (f: Flight) => tripOfFlight(f).on + HOUR <= now;
  const line = (f: Flight, i: number) => {
    const { m, d } = parseKey(f.day);
    return (
      <Row
        key={f.id} first={i === 0} icon="airplane-tilt" title={t('{from} to {to}', { from: placeName(f.from), to: placeName(f.to) })}
        hint={`${d} ${t(MONTHS[m - 1])}, ${clockText(tripOfFlight(f).off, f.from.tz, h24).join(' ').trim()}`} onPress={() => router.push(`/flight/view?id=${f.id}`)}
      />
    );
  };
  const coming = sorted.filter((f) => !over(f));
  const past = sorted.filter(over).reverse();
  return (
    <Page title={t('On a flight')}>
      <View style={[styles.intro, { backgroundColor: c.wall }]}>
        <Lattice height={200} />
        <Txt style={{ flex: 1 }} color={c.onWall}>{t('Enter your flight once. Taqwa then shows when each prayer falls on board and where the Qibla is from your seat, also without internet.')}</Txt>
        <Scene scene="flight" width={88} edge />
      </View>
      {coming.length > 0 && <Section title={t('Your flights')}>{coming.map(line)}</Section>}
      <Btn kind={coming.length ? 'soft' : 'main'} icon="plus" title={t('Add a flight')} onPress={() => router.push('/flight/edit')} style={{ marginTop: 20 }} />
      {past.length > 0 && <Section title={t('Earlier flights')}>{past.map(line)}</Section>}
      <Section title={t('See also')}>
        <Row first title={t('Praying on a journey')} onPress={() => open('/guide/travel')} />
        <Row title={t('Dua for a journey')} onPress={() => open('/dua/97')} />
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({ intro: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 24, padding: 20, marginTop: 4, overflow: 'hidden' } });

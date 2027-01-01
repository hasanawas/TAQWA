import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { router } from 'expo-router';
import { archPath } from '../components/Arch';
import { Wall } from '../components/Lattice';
import { NoPlace } from '../components/NoPlace';
import { Btn, Note, Page, Row, Section, Txt } from '../components/ui';
import { t } from '../i18n';
import { needleOff } from '../lib/north.ts';
import { distanceKm, KAABA, qiblaFrom } from '../lib/prayer.ts';
import { sunAt, sunOverBearing } from '../lib/sky.ts';
import { clockText } from '../lib/time.ts';
import { knock } from '../native/haptics';
import { compassNeedsPlace, watchHeading, type Heading, type NoHeading } from '../native/heading';
import { findNearby } from '../native/maps';
import { useSize } from '../native/size';
import { nowMs, use24, useNow, type Now } from '../state/clock';
import { placeName } from '../lib/cities.ts';
import { scriptFont, scriptOf } from '../native/scripts';
import { F, useTheme } from '../theme';

const points = () => [t('north'), t('north-east'), t('east'), t('south-east'), t('south'), t('south-west'), t('west'), t('north-west')];
const LETTERS = ['N', 'E', 'S', 'W'];
const pointOf = (bearing: number) => points()[Math.round(bearing / 45) % 8];
/** From -180 (left) to 180 (right). */
const turn = (from: number, to: number) => ((to - from + 540) % 360) - 180;
const NEAR = 4;

export function Qibla({ root }: { root?: boolean }) {
  const now = useNow();
  return now ? <Finder now={now} root={root} /> : <NoPlace root={root} title={t('Qibla')} why={t('The direction depends on where you are.')} />;
}

function Finder({ now, root }: { now: Now; root?: boolean }) {
  const { c } = useTheme();
  const size = Math.min(useSize().width - 40, 330);
  const { lat, lon } = now.place;
  const bearing = useMemo(() => qiblaFrom(lat, lon), [lat, lon]);
  const km = Math.round(distanceKm(lat, lon, KAABA.lat, KAABA.lon));
  const [heading, setHeading] = useState<Heading | null>(null);
  const [state, setState] = useState<'waiting' | 'on' | NoHeading>('waiting');
  const [tapped, setTapped] = useState(false);
  const needle = useMemo(() => needleOff(lat, lon, nowMs()), [lat, lon]);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    void watchHeading(
      tapped,
      (h) => { setHeading(h.trueNorth ? h : { ...h, degrees: (h.degrees + needle + 360) % 360 }); setState('on'); },
      setState,
    ).then((s) => { if (gone) s(); else stop = s; });
    return () => { gone = true; stop?.(); };
  }, [tapped, needle]);

  const off = heading ? turn(heading.degrees, bearing) : null;
  const there = off !== null && Math.abs(off) <= NEAR;
  const was = useRef(false);
  useEffect(() => {
    if (there && !was.current) knock();
    was.current = there;
  }, [there]);

  // Turn the short way round, never the long way past north.
  const still = useReducedMotion();
  const angle = useSharedValue(0);
  useEffect(() => {
    if (!heading) return;
    const next = angle.value + turn(((angle.value % 360) + 360) % 360, (360 - heading.degrees) % 360);
    angle.value = still ? next : withTiming(next, { duration: 120 });
  }, [heading, still, angle]);
  const dial = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));

  return (
    <Page root={root} title={t('Qibla')}>
      <Wall height={260} style={styles.wall}>
        <View style={{ width: size, height: size + 34, alignItems: 'center' }}>
          {/* The niche of a mosque wall. It lights up when the phone faces the Kaaba. */}
          <Svg width={54} height={66} style={{ marginBottom: -38, zIndex: 1 }} aria-hidden>
            <Path d={archPath(50, 62, 2, 2)} fill={there ? '#D6B56D' : c.tone('#0B6B50')} stroke={there ? '#D6B56D' : c.tone('#A7C4AE')} strokeOpacity={0.8} strokeWidth={1.6} />
          </Svg>
          <Animated.View style={[{ width: size, height: size }, dial]}>
            <Dial size={size} bearing={bearing} there={there} />
          </Animated.View>
        </View>
        <View style={{ alignItems: 'center', gap: 2, minHeight: 62 }} accessibilityLiveRegion="polite">
          <Txt kind="title" center size={25} color={there ? c.gold : c.onWall}>
            {there ? t('You are facing the Qibla') : off !== null ? (off > 0 ? t('Turn right {n}°', { n: Math.round(off) }) : t('Turn left {n}°', { n: Math.round(-off) })) : `${Math.round(bearing)}° ${pointOf(bearing)}`}
          </Txt>
          <Txt kind="small" center color={c.onWallSoft}>
            {off === null ? t('from north, seen from {place}', { place: placeName(now.place) }) : t('{n}° from north, {km} km to Makkah', { n: Math.round(bearing), km: km.toLocaleString('en') })}
          </Txt>
        </View>
        {state === 'ask' && compassNeedsPlace && <Txt kind="small" center color={c.onWallSoft} style={{ marginTop: 8 }}>{t('An iPhone only shares its compass with apps that may use your location. Taqwa keeps it on your phone.')}</Txt>}
        {state === 'ask' && <Btn title={t('Turn on the compass')} kind="gold" icon="compass" onPress={() => { setState('waiting'); setTapped(true); }} style={{ marginTop: 10 }} />}
      </Wall>

      {heading && heading.accuracy <= 1 && <Note icon="infinity">{t('The compass is not sure. Move your phone in a figure of eight, away from metal and magnets.')}</Note>}
      {state === 'none' && <Note icon="compass">{t('There is no compass here. On a phone the circle turns with you. Until then, use a compass, a map or the sun.')}</Note>}
      {state === 'blocked' && (
        <>
          <Note icon="compass">{t('Your phone does not share its compass with Taqwa. Allow the location for Taqwa in the phone settings, or use a map or the sun.')}</Note>
          <Btn kind="soft" icon="gear-six" title={t('Open phone settings')} onPress={() => void Linking.openSettings()} style={{ marginTop: 10 }} />
        </>
      )}

      <WithTheSun now={now} bearing={bearing} />
      <Section box title={t('Good to know')} foot={t('Facing the general direction of the Kaaba is enough when you cannot find the exact line. A small difference does not spoil your prayer.')}>
        <Row first icon="map-pin" title={t('Your place is {name}', { name: placeName(now.place) })} hint={now.place.gps ? t('Found by GPS') : t('For the exact direction, use your GPS location')} onPress={() => router.push('/place')} />
        <Row icon="mosque" title={t('Mosques nearby')} hint={t('Opens your maps app')} onPress={() => void findNearby('mosque')} />
        <Row icon="airplane-tilt" title={t('On a flight')} hint={t('Prayer times on board and the Qibla from your seat')} onPress={() => router.push('/flight')} />
      </Section>
    </Page>
  );
}

/** A dial with north at the top. The Kaaba sits on the rim where the Qibla is. */
function Dial({ size, bearing, there }: { size: number; bearing: number; there: boolean }) {
  const { c } = useTheme();
  const on = (deg: number, r: number) => [150 + r * Math.sin((deg * Math.PI) / 180), 150 - r * Math.cos((deg * Math.PI) / 180)];
  const [kx, ky] = on(bearing, 100);
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" aria-hidden>
      <Circle cx={150} cy={150} r={138} fill={c.tone('#0B6B50')} fillOpacity={0.35} stroke={c.tone('#A7C4AE')} strokeOpacity={0.45} strokeWidth={1.5} />
      {Array.from({ length: 72 }, (_, i) => {
        const deg = i * 5;
        const main = deg % 30 === 0;
        const [x1, y1] = on(deg, 134);
        const [x2, y2] = on(deg, main ? 124 : 129);
        return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c.tone('#A7C4AE')} strokeOpacity={main ? 0.9 : 0.4} strokeWidth={main ? 2 : 1.2} />;
      })}
      {LETTERS.map((l, i) => {
        const [x, y] = on(i * 90, 108);
        const near = Math.abs(turn(i * 90, bearing)) < 14;
        return near ? null : <SvgText key={l} x={x} y={y + 6} textAnchor="middle" fontFamily={scriptFont(scriptOf(t(l)) ?? '', true) ?? F.title} fontSize={17} fill={l === 'N' ? '#FAF8F0' : c.tone('#A7C4AE')}>{t(l)}</SvgText>;
      })}
      <Line x1={150} y1={150} x2={on(bearing, 78)[0]} y2={on(bearing, 78)[1]} stroke="#D6B56D" strokeWidth={3} strokeLinecap="round" />
      <Circle cx={150} cy={150} r={6} fill="#D6B56D" />
      <G transform={`rotate(${bearing} ${kx} ${ky})`}>
        {there && <Circle cx={kx} cy={ky} r={25} fill="#D6B56D" fillOpacity={0.22} />}
        <Rect x={kx - 14} y={ky - 14} width={28} height={28} rx={3} fill="#202B26" stroke="#D6B56D" strokeWidth={1.6} />
        <Rect x={kx - 14} y={ky - 7} width={28} height={4.6} fill="#D6B56D" />
      </G>
    </Svg>
  );
}

/** Works everywhere and needs no compass: at one moment of the day the sun stands exactly over the Qibla. */
function WithTheSun({ now, bearing }: { now: Now; bearing: number }) {
  const h24 = use24();
  const { lat, lon, tz } = now.place;
  const show = (ms: number) => clockText(ms, tz, h24).join(' ').trim();
  const at = useMemo(() => sunOverBearing(now.today.sunrise + 10 * 60_000, now.today.maghrib - 5 * 60_000, lat, lon, bearing), [now.today, lat, lon, bearing]);
  const behind = useMemo(() => sunOverBearing(now.today.sunrise + 10 * 60_000, now.today.maghrib - 5 * 60_000, lat, lon, (bearing + 180) % 360), [now.today, lat, lon, bearing]);
  const sun = sunAt(now.ms, lat, lon);
  const up = sun.altitude > 4 && sun.altitude < 75;
  const by = Math.round(turn(sun.azimuth, bearing));
  return (
    <Section box={at !== null || behind !== null || up} title={t('Check with the sun')} hint={at === null && behind === null ? t('Today the sun does not stand over the Qibla from here. Use the line below while the sun is out.') : undefined}>
      {at !== null ? (
        <Row first icon="sun" title={t('At {time} face the sun', { time: show(at) })} hint={t('At that moment today the sun stands over the Qibla. Do not look straight at it: turn until your shadow falls behind you.')} />
      ) : behind !== null ? (
        <Row first icon="sun" title={t('At {time} follow your shadow', { time: show(behind) })} hint={t('At that moment today your shadow points to the Qibla.')} />
      ) : null}
      {up && <Row first={at === null && behind === null} icon="sun-dim" title={Math.abs(by) < 4 ? t('Right now the sun is over the Qibla') : by > 0 ? t('Now: {n}° to the right of the sun', { n: by }) : t('Now: {n}° to the left of the sun', { n: -by })} hint={t('Face the sun with your eyes down, then turn that far. A fist at arm’s length is about 10°.')} />}
    </Section>
  );
}

const styles = StyleSheet.create({
  wall: { alignItems: 'center', paddingTop: 18, paddingHorizontal: 14, marginTop: 6 },
});

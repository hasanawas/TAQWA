// The pieces of the flight pages: finding an airport, the way through day and night, and the Qibla from a seat.
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { rtl, t } from '../i18n';
import { placeName } from '../lib/cities.ts';
import { nearAirports, searchAirports, skyAt, type Airport, type AirportFile, type Spot } from '../lib/flight.ts';
import { loadAirports } from '../state/flight';
import { countryName } from '../state/places';
import { get } from '../state/store';
import { F, useTheme } from '../theme';
import { ICONS } from './icon-paths';
import { Press, Row, Search, Txt } from './ui';

/** Finds an airport by its code, its town or its name. */
export function AirportFinder({ onPick, near }: { onPick: (a: Airport) => void; /** Offer the airports around the user before anything is typed. */ near?: boolean }) {
  const { c } = useTheme();
  const [words, setWords] = useState('');
  const [file, setFile] = useState<AirportFile | null>(null);
  const query = useDeferredValue(words);
  useEffect(() => void loadAirports().then(setFile, () => {}), []);
  const typed = query.trim().length > 1;
  const found = useMemo(() => {
    const place = get().place;
    return !file ? [] : typed ? searchAirports(file, query) : near && place ? nearAirports(file, place) : [];
  }, [file, query, typed, near]);
  return (
    <View style={{ gap: 10 }}>
      <Search value={words} onChange={setWords} placeholder={t('Town, airport or code, like CMB')} />
      {!typed && found.length > 0 && <Txt kind="small">{t('Near you')}</Txt>}
      <View>
        {typed && !file ? <ActivityIndicator color={c.primary} style={{ margin: 20 }} /> : null}
        {found.map((a, i) => <Row key={a.code} first={i === 0} title={placeName(a)} hint={[a.airport, countryName(a)].filter(Boolean).join(' · ')} value={a.code} arrow={false} onPress={() => onPick(a)} />)}
        {typed && file && !found.length ? <Txt kind="small" style={{ paddingVertical: 12 }}>{t('No airport with that name. Try the nearest large town, or the code of three letters on your ticket.')}</Txt> : null}
      </View>
    </View>
  );
}

const SKIES = { day: '#D6B56D', dusk: '#7FAE92', night: '#23564A' };
const POINTS = 48;

/** The flight as a curve from one airport to the other: gold by day, dark by night, with a light where a prayer begins. Tap it to go there. */
export function FlightSky({ width, off, on, at, moment, lights, from, to, onMoment }: { width: number; off: number; on: number; at: (ms: number) => Spot; moment: number; lights: number[]; from: string; to: string; onMoment: (ms: number) => void }) {
  const { c, fs } = useTheme();
  const height = Math.round(width * 0.36);
  const [x0, x1, low, high] = [16, width - 16, height - 10, -height * 0.62];
  const timeOf = (share: number) => off + share * (on - off);
  const shareOf = (ms: number) => Math.min(1, Math.max(0, (ms - off) / (on - off)));
  // In a language read from the right, the flight begins on the right.
  const point = (share: number): [number, number] => {
    const s = rtl() ? 1 - share : share;
    return [x0 + (x1 - x0) * s, (1 - s) ** 2 * low + 2 * s * (1 - s) * high + s ** 2 * low];
  };
  const pieces = useMemo(() => Array.from({ length: POINTS }, (_, i) => skyAt(at(off + ((i + 0.5) / POINTS) * (on - off)), off + ((i + 0.5) / POINTS) * (on - off))), [at, off, on]);
  const here = shareOf(moment);
  const [px, py] = point(here);
  const [ax, ay] = point(Math.max(0, here - 0.01));
  const [bx, by] = point(Math.min(1, here + 0.01));
  const tilt = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  return (
    <View>
      <Press
        quiet
        accessibilityElementsHidden
        importantForAccessibility="no"
        onPress={(e) => {
          const s = Math.min(1, Math.max(0, (e.nativeEvent.locationX - x0) / (x1 - x0)));
          onMoment(timeOf(rtl() ? 1 - s : s));
        }}
        style={{ width, height }}
      >
        <View pointerEvents="none">
          <Svg width={width} height={height} aria-hidden>
            {pieces.map((sky, i) => {
              const [a, b] = [point(i / POINTS), point((i + 1) / POINTS)];
              return <Line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c.tone(SKIES[sky])} strokeWidth={5} strokeLinecap="round" />;
            })}
            {[0, 1].map((s) => <Circle key={s} cx={point(s)[0]} cy={point(s)[1]} r={6} fill={c.wall} stroke={c.onWall} strokeWidth={2} />)}
            {lights.map((ms) => {
              const [x, y] = point(shareOf(ms));
              return <Circle key={ms} cx={x} cy={y} r={6.5} fill={c.onWall} stroke={c.wall} strokeWidth={2.5} />;
            })}
            <Circle cx={px} cy={py} r={17} fill={c.wall} />
            {/* The drawn plane points to the upper right. */}
            <G transform={`translate(${px} ${py}) rotate(${tilt + 45}) scale(0.115) translate(-128 -128)`}><Path d={ICONS['airplane-tilt']} fill={c.onWall} stroke={c.onWall} strokeWidth={8} /></G>
          </Svg>
        </View>
      </Press>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: fs(22) }}>
        <Txt kind="strong" color={c.onWall}>{from}</Txt>
        <Txt kind="strong" color={c.onWall}>{to}</Txt>
      </View>
    </View>
  );
}

// Seen from above, nose up, on a field of 200.
const PLANE = 'M100 34C105 34 109 43 109 56V82L158 112V122L109 108V144L124 156V163L100 157L76 163V156L91 144V108L42 122V112L91 82V56C91 43 95 34 100 34Z';

/** A plane seen from above, with the Kaaba on the side where the Qibla is. */
export function SeatDial({ size, degrees }: { size: number; degrees: number }) {
  const { c } = useTheme();
  const on = (r: number) => [100 + r * Math.sin((degrees * Math.PI) / 180), 100 - r * Math.cos((degrees * Math.PI) / 180)];
  const [kx, ky] = on(80);
  const [lx, ly] = on(62);
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" aria-hidden>
      <Circle cx={100} cy={100} r={96} fill={c.tone('#0B6B50')} fillOpacity={0.35} stroke={c.tone('#A7C4AE')} strokeOpacity={0.45} strokeWidth={1.5} />
      {[0, 3, 6, 9].map((h) => {
        const away = Math.abs(((h * 30 - degrees + 540) % 360) - 180);
        const [x, y] = [100 + 82 * Math.sin((h * Math.PI) / 6), 100 - 82 * Math.cos((h * Math.PI) / 6)];
        return away < 20 ? null : <SvgText key={h} x={x} y={y + 5} textAnchor="middle" fontFamily={F.number} fontSize={15} fill={c.tone('#A7C4AE')}>{h || 12}</SvgText>;
      })}
      <Path d={PLANE} fill={c.onWall} fillOpacity={0.9} />
      <Line x1={100} y1={100} x2={lx} y2={ly} stroke="#D6B56D" strokeWidth={5} strokeLinecap="round" />
      <Circle cx={100} cy={100} r={6} fill="#D6B56D" />
      <G transform={`rotate(${degrees} ${kx} ${ky})`}>
        <Rect x={kx - 12} y={ky - 12} width={24} height={24} rx={3} fill="#202B26" stroke="#D6B56D" strokeWidth={1.8} />
        <Rect x={kx - 12} y={ky - 6} width={24} height={4} fill="#D6B56D" />
      </G>
    </Svg>
  );
}

import { memo, useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { t } from '../i18n';
import { moonPhase, sunAt } from '../lib/sky.ts';
import type { TimeKey } from '../lib/prayer.ts';
import { clockText, countdown } from '../lib/time.ts';
import { use24, useNames, useSeconds, type Now } from '../state/clock';
import { F, useTheme } from '../theme';
import { archPath } from './Arch';
import { Txt } from './ui';

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;

// The sky at different heights of the sun, all mixed from the app's own colors:
// top, middle and the band along the horizon.
const SKY: [altitude: number, top: RGB, middle: RGB, horizon: RGB][] = [
  [-18, rgb('#02241B'), rgb('#043629'), rgb('#064E3B')],
  [-10, rgb('#043629'), rgb('#085642'), rgb('#4E8E73')],
  [-3, rgb('#0A5C45'), rgb('#6BA387'), rgb('#DDBF7E')],
  [3, rgb('#5E9B7E'), rgb('#B4CFB8'), rgb('#F0DDB0')],
  [15, rgb('#93BB9F'), rgb('#D2E2D3'), rgb('#F8F1DD')],
  [40, rgb('#A7C4AE'), rgb('#DCE8DC'), rgb('#FAF8F0')],
];
function skyAt(altitude: number) {
  let i = 0;
  while (i < SKY.length - 2 && altitude > SKY[i + 1][0]) i++;
  const [a0, ...from] = SKY[i];
  const [a1, ...to] = SKY[i + 1];
  const k = Math.min(1, Math.max(0, (altitude - a0) / (a1 - a0)));
  return from.map((v, j) => mix(v, to[j], k));
}

const STARS = [[0.3, 0.33, 1.3], [0.42, 0.2, 1], [0.58, 0.26, 1.5], [0.68, 0.38, 1], [0.24, 0.46, 1], [0.5, 0.42, 0.9], [0.77, 0.47, 1.3], [0.37, 0.5, 0.8], [0.62, 0.52, 0.8]];

/** The lit part of the moon as a shape. Phase runs from 0 (new) through 0.5 (full) to 1. */
function moonShape(x: number, y: number, r: number, phase: number, southern: boolean) {
  const lit = Math.cos(phase * 2 * Math.PI); // 1 new, -1 full
  const waxing = phase < 0.5 !== southern;
  const rx = Math.abs(lit) * r;
  const sweepEdge = waxing ? 1 : 0;
  const bulge = lit > 0 === waxing ? 0 : 1;
  return `M${x} ${y - r}A${r} ${r} 0 0 ${sweepEdge} ${x} ${y + r}A${rx.toFixed(2)} ${r} 0 0 ${bulge} ${x} ${y - r}Z`;
}

/**
 * The sky above the user, seen through an arched window. The gold sun stands at its
 * real height for this place and minute. At night the moon shows its real phase.
 */
export const SkyWindow = memo(function SkyWindow({ now, width }: { now: Now; width: number }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  const w = width;
  const h = Math.round(w * 0.98);
  const horizon = Math.round(h * 0.6);
  const { place, today, ms } = now;
  const altitude = sunAt(ms, place.lat, place.lon).altitude;
  const [top, middle, low] = skyAt(altitude);

  const path = useMemo(() => {
    const peak = sunAt((today.sunrise + today.maghrib) / 2, place.lat, place.lon).altitude;
    const at = (time: number) => {
      const f = (time - today.sunrise) / (today.maghrib - today.sunrise);
      const a = sunAt(time, place.lat, place.lon).altitude;
      return { x: w * (0.1 + 0.8 * f), y: horizon - (horizon - h * 0.2) * Math.max(-0.12, a / Math.max(12, peak)) };
    };
    const steps = Array.from({ length: 33 }, (_, i) => at(today.sunrise + ((today.maghrib - today.sunrise) * i) / 32));
    return { at, line: steps.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('') };
  }, [today, place.lat, place.lon, w, h, horizon]);

  const day = ms >= today.sunrise && ms <= today.maghrib;
  const sun = path.at(ms);
  const night = altitude < -4;
  // The moon crosses from one side to the other between sunset and sunrise.
  const nightStart = ms < today.sunrise ? now.yesterday.maghrib : today.maghrib;
  const nightEnd = ms < today.sunrise ? today.sunrise : now.tomorrow.sunrise;
  const n = Math.min(1, Math.max(0, (ms - nightStart) / (nightEnd - nightStart)));
  const moon = { x: w * (0.2 + 0.6 * n), y: horizon - (horizon - h * 0.2) * Math.sin(Math.PI * (0.18 + 0.64 * n)) };
  const phase = moonPhase(ms);
  const dark = Math.min(1, Math.max(0, (-altitude - 5) / 9));
  const outline = archPath(w - 2, h - 1, 1, 1);

  return (
    <View style={{ width: w, height: h }}>
      <Svg width={w} height={h} aria-hidden>
        <Defs>
          <ClipPath id={`${id}a`}>
            <Path d={outline} />
          </ClipPath>
          <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2={horizon} gradientUnits="userSpaceOnUse">
            <Stop offset="0.05" stopColor={top} />
            <Stop offset="0.62" stopColor={middle} />
            <Stop offset="1" stopColor={low} />
          </LinearGradient>
          <LinearGradient id={`${id}g`} x1="0" y1={horizon - 14} x2="0" y2={h} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={c.dark ? '#0D4C39' : '#0B6B50'} />
            <Stop offset="1" stopColor={c.dark ? '#0A3528' : '#085A44'} />
          </LinearGradient>
        </Defs>
        <G clipPath={`url(#${id}a)`}>
          <Rect width={w} height={h} fill={`url(#${id}s)`} />
          {night && STARS.map(([x, y, r], i) => <Circle key={i} cx={w * x} cy={h * y} r={r} fill="#FAF8F0" opacity={dark * 0.75} />)}
          {!night && <Path d={path.line} fill="none" stroke={altitude > 3 ? '#064E3B' : '#FAF8F0'} strokeOpacity={0.35} strokeWidth={1.4} strokeDasharray="1 5" strokeLinecap="round" />}
          {day && (['dhuhr', 'asr'] as const).map((k) => {
            const p = path.at(today[k]);
            return <Circle key={k} cx={p.x} cy={p.y} r={3.4} fill={ms >= today[k] ? '#0B6B50' : '#FAF8F0'} stroke="#0B6B50" strokeWidth={1.4} />;
          })}
          {!night && altitude > -4 && (
            <>
              <Circle cx={sun.x} cy={sun.y} r={27} fill="#D6B56D" opacity={0.18} />
              <Circle cx={sun.x} cy={sun.y} r={15} fill="#D6B56D" />
            </>
          )}
          {night && (
            <G opacity={0.35 + 0.65 * dark}>
              <Circle cx={moon.x} cy={moon.y} r={13} fill="#FAF8F0" opacity={0.14} />
              <Path d={moonShape(moon.x, moon.y, 13, phase, place.lat < 0)} fill="#F2E6C4" />
            </G>
          )}
          <Path d={`M0 ${horizon + 2}C${w * 0.2} ${horizon - 16} ${w * 0.36} ${horizon - 12} ${w * 0.55} ${horizon - 1}S${w * 0.86} ${horizon - 13} ${w} ${horizon - 4}V${h}H0Z`} fill={c.dark ? '#1B5A46' : '#2B7F64'} opacity={0.75} />
          <Path d={`M0 ${horizon + 14}C${w * 0.22} ${horizon + 2} ${w * 0.45} ${horizon - 3} ${w * 0.66} ${horizon + 5}S${w * 0.9} ${horizon + 12} ${w} ${horizon + 8}V${h}H0Z`} fill={`url(#${id}g)`} />
        </G>
        <Path d={outline} fill="none" stroke="#FAF8F0" strokeOpacity={0.5} strokeWidth={1.6} />
      </Svg>
      <View style={[styles.words, { height: h - horizon - 8 }]}>
        <Next now={now} />
      </View>
    </View>
  );
});

/** "Asr in", the time left, and the clock time. Only this part changes every second. */
function Next({ now }: { now: Now }) {
  const { c, fs } = useTheme();
  const names = useNames();
  const h24 = use24();
  const ms = useSeconds();
  const { key, at } = now.current.next;
  const [time, half] = clockText(at, now.place.tz, h24);
  const name = names[key as TimeKey];
  const left = countdown(at - ms);
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={t('{name} is at {time}', { name, time: `${time} ${half}` })} style={{ alignItems: 'center' }}>
      <Txt kind="text" size={16} color="#DCE8DC" style={{ fontFamily: F.medium }}>{t('{name} in', { name })}</Txt>
      <Txt kind="number" size={42} color={c.onWall} style={{ lineHeight: fs(48), letterSpacing: -0.5 }}>{left}</Txt>
      <Txt kind="text" size={16} color="#DCE8DC" style={{ fontFamily: F.medium }}>{t('at {time}', { time: `${time} ${half}`.trim() })}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  words: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});

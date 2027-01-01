import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { PRAYERS } from '../lib/prayer.ts';
import { clockAt, MIN } from '../lib/time.ts';
import type { Now } from '../state/clock';
import { useTheme } from '../theme';
import { Next } from './SkyWindow';

const R = 132;
/** Noon stands at the top and midnight at the bottom, as the sun does. */
const spot = (hours: number, r = R) => {
  const a = ((hours / 24) * 360 + 90) * (Math.PI / 180);
  return [150 + r * Math.cos(a), 150 + r * Math.sin(a)] as const;
};

/** The whole day as a circle: light from sunrise to sunset, a point for each prayer, and the sun or the moon where it is now. */
export const DayDial = memo(function DayDial({ now, width }: { now: Now; width: number }) {
  const { c } = useTheme();
  const hour = (ms: number) => {
    const k = clockAt(ms, now.place.tz);
    return k.h + k.min / 60;
  };
  const { today, ms } = now;
  const [x1, y1] = spot(hour(today.sunrise));
  const [x2, y2] = spot(hour(today.maghrib));
  const [x, y] = spot(hour(ms));
  const day = ms >= today.sunrise && ms < today.maghrib;
  return (
    <View style={{ width, height: width, alignItems: 'center', justifyContent: 'center', marginBottom: 22 }}>
      <Svg width={width} height={width} viewBox="0 0 300 300" style={{ position: 'absolute' }} aria-hidden>
        <Circle cx={150} cy={150} r={R} fill="none" stroke={c.wallRaised} strokeWidth={14} />
        <Path d={`M${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 ${today.maghrib - today.sunrise > 720 * MIN ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`} fill="none" stroke={c.onWallSoft} strokeOpacity={0.75} strokeWidth={14} strokeLinecap="round" />
        {PRAYERS.map((k) => {
          const [px, py] = spot(hour(today[k]));
          const come = ms >= today[k];
          return <Circle key={k} cx={px} cy={py} r={5} fill={come ? c.gold : c.wall} stroke={c.gold} strokeWidth={2} />;
        })}
        <Circle cx={x} cy={y} r={19} fill={c.gold} opacity={0.28} />
        <Circle cx={x} cy={y} r={12} fill={day ? c.gold : '#F2E6C4'} stroke={c.wall} strokeWidth={2.5} />
      </Svg>
      <Next now={now} most={1.3} />
    </View>
  );
});

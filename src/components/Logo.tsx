import Svg, { Path } from 'react-native-svg';
import { MARK_BODY, MARK_DOOR, MARK_LIGHT } from './logo-paths';

type Props = { size: number; body: string; light: string };

/** The Hidayah mark, cropped to its own edges. */
export function Logo({ size, body, light }: Props) {
  return (
    <Svg width={(size * 552) / 612} height={size} viewBox="236 206 552 612">
      <Path d={MARK_BODY} fill={body} />
      <Path d={MARK_LIGHT} fill={light} />
      <Path d={MARK_DOOR} fill={light} />
    </Svg>
  );
}

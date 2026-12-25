import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { APP_NAME } from '../brand';
import { LETTER, WORD } from './logo-paths';

type Props = { height: number; body: string; dots: string; letter?: boolean };

/** The word تقوى, or only its first letter where there is little room. */
export function Logo({ height, body, dots, letter }: Props) {
  const mark = letter ? LETTER : WORD;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={APP_NAME}>
      <Svg width={height * mark.ratio} height={height} viewBox={mark.viewBox}>
        <G transform={mark.transform}>
          <Path d={mark.body} fill={body} />
          {mark.dots.map(([x, y]) => <Circle key={x} cx={x} cy={y} r={mark.dotR} fill={dots} />)}
        </G>
      </Svg>
    </View>
  );
}

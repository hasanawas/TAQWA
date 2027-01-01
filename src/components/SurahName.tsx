import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { surahs } from '../state/quran';
import { useWritten } from '../state/written';
import { Arabic } from './ui';

/** The tallest name. All names keep the size of their letters, so they look right in a list. */
const TALL = 288;

/** The name of a surah in the writing of the Madinah mushaf. What is around it must name it for a screen reader. */
export const SurahName = memo(function SurahName({ s, size, most, color }: { s: number; /** The height of its line. */ size: number; /** No wider than this. */ most?: number; color: string }) {
  const name = useWritten(s);
  if (!name) return <View style={{ height: size, justifyContent: 'center' }} aria-hidden><Arabic font="arabicBold" size={size * 0.5} line={1.5} color={color} numberOfLines={1}>{surahs[s - 1].ar}</Arabic></View>;
  const scale = Math.min(size / TALL, most ? most / name.w : 1);
  return (
    <View style={{ height: size, justifyContent: 'center', flexShrink: 0 }} aria-hidden>
      <Svg width={name.w * scale} height={name.h * scale} viewBox={`0 0 ${name.w} ${name.h}`}><Path d={name.d} fill={color} /></Svg>
    </View>
  );
});

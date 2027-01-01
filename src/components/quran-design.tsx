// What people can choose about the look of the Quran pages, each with a preview.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { rtl, t } from '../i18n';
import { framePath, khatam, type QuranDesign } from '../lib/quran-design.ts';
import { meantBy, surahs } from '../state/quran';
import { get, patch, useApp } from '../state/store';
import { useTheme } from '../theme';
import { archPath } from './Arch';
import { Icon } from './Icon';
import { Lattice } from './Lattice';
import { MiniPlayer } from './player-look';
import { SurahName } from './SurahName';
import { SurahWindow } from './SurahWindow';
import { Press, Section, Txt } from './ui';

const choose = (some: Partial<QuranDesign>) => patch('quran', { design: { ...get().quran.design, ...some } });

/** The number of a surah or juz, in the mark that the person likes. */
export function Numbered({ n, mark }: { n: number; mark?: QuranDesign['number'] }) {
  const { c } = useTheme();
  const kept = useApp((s) => s.quran.design.number);
  const design = mark ?? kept;
  const star = design === 'star';
  return (
    <View style={styles.number}>
      {design !== 'plain' && (
        <Svg width={42} height={44} style={StyleSheet.absoluteFill} aria-hidden>
          {star ? <Path d={khatam(21, 22, 20)} fill={c.tint} stroke={c.gold} strokeWidth={1.2} strokeLinejoin="round" /> : <Path d={archPath(36, 42, 3, 1, 6)} fill={c.tint} />}
        </Svg>
      )}
      <Txt kind="number" size={design === 'plain' ? 17 : 13.5} most={1.25} center color={design === 'plain' ? c.primary : c.onTint} style={!star && design !== 'plain' ? { marginTop: 9 } : undefined}>{String(n)}</Txt>
    </View>
  );
}

/** What stands above a surah: its name as the printed mushaf writes it, and a line about it. */
export function Heading({ s, design }: { s: number; design: QuranDesign['heading'] }) {
  const { c } = useTheme();
  const x = surahs[s - 1];
  // The space before each dot does not break, so that no line begins with a dot.
  const about = [...(rtl() ? [] : [x.en, meantBy(x)]), t('{n} ayahs', { n: x.count }), x.type === 'meccan' ? t('Makkah') : t('Madinah')].filter(Boolean).join('\u00a0· ');
  const words = (name: string, line: string, size = 50) => (
    <View style={{ alignItems: 'center', gap: 3 }}>
      <SurahName s={s} size={size} most={200} color={name} />
      <Txt kind="tiny" center color={line}>{about}</Txt>
    </View>
  );
  if (design === 'frame') return <Framed>{words(c.dark ? c.gold : c.primary, c.soft)}</Framed>;
  if (design === 'window') {
    return (
      <View style={{ alignItems: 'center', gap: 10 }}>
        <SurahWindow s={s} width={118} />
        {words(c.dark ? c.gold : c.primary, c.soft, 54)}
      </View>
    );
  }
  return (
    <View style={[styles.band, { backgroundColor: c.wall }]}>
      <Lattice height={110} strength={0.16} />
      <Arches side="left" />
      {words(c.gold, c.onWallSoft)}
      <Arches side="right" />
    </View>
  );
}
/** One small arch inside another, at the end of the band. */
function Arches({ side }: { side: 'left' | 'right' }) {
  const { c } = useTheme();
  return (
    <Svg width={34} height={42} style={[styles.arches, { [side]: 14 }]} aria-hidden>
      <Path d={archPath(30, 38, 2, 2, 4)} fill="none" stroke={c.gold} strokeWidth={1.4} />
      <Path d={archPath(18, 26, 8, 11, 2)} fill={c.gold} fillOpacity={0.22} stroke={c.gold} strokeOpacity={0.7} strokeWidth={1} />
    </Svg>
  );
}
function Framed({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  return (
    <View onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; setBox({ w, h }); }} style={styles.frame}>
      {box && (
        <Svg width={box.w} height={box.h} style={StyleSheet.absoluteFill} aria-hidden>
          <Path d={framePath(box.w, box.h, 1)} fill={c.raised} stroke={c.gold} strokeWidth={1.6} />
          <Path d={framePath(box.w, box.h, 6)} fill="none" stroke={c.gold} strokeOpacity={0.65} strokeWidth={0.9} />
        </Svg>
      )}
      {children}
    </View>
  );
}

/** Designs to choose from, each with its picture. `wide` puts one under the other. */
export function Designs<T extends string>({ label, options, value, onChange, wide }: { label: string; options: { id: T; label: string; picture: ReactNode }[]; value: T; onChange: (id: T) => void; wide?: boolean }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={wide ? { gap: 12 } : styles.three}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Press key={o.id} accessibilityRole="radio" accessibilityLabel={o.label} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(o.id)} style={[styles.design, !wide && { flex: 1, minWidth: 92 }, { borderColor: on ? c.primary : c.line, backgroundColor: c.bg }]}>
            <View style={wide ? { alignSelf: 'stretch' } : styles.picture} aria-hidden importantForAccessibility="no-hide-descendants">{o.picture}</View>
            <View style={styles.label}>
              {on && <Icon name="check" size={15} color={c.primary} />}
              <Txt kind="small" center color={on ? c.primary : c.text} style={{ flexShrink: 1 }}>{o.label}</Txt>
            </View>
          </Press>
        );
      })}
    </View>
  );
}

export function PlayerDesigns() {
  const { player } = useApp((s) => s.quran.design);
  const looks: { id: QuranDesign['player']; label: string }[] = [{ id: 'window', label: t('Picture') }, { id: 'words', label: t('Words') }, { id: 'star', label: t('Star shape') }];
  return <Designs label={t('Look of the player')} options={looks.map((o) => ({ ...o, picture: <MiniPlayer look={o.id} /> }))} value={player} onChange={(x) => choose({ player: x })} />;
}
export function NumberDesigns() {
  const { number } = useApp((s) => s.quran.design);
  const marks: { id: QuranDesign['number']; label: string }[] = [{ id: 'arch', label: t('Arch') }, { id: 'star', label: t('Star shape') }, { id: 'plain', label: t('Plain') }];
  return <Designs label={t('Number of a surah')} options={marks.map((o) => ({ ...o, picture: <Numbered n={36} mark={o.id} /> }))} value={number} onChange={(x) => choose({ number: x })} />;
}
export function HeadingDesigns() {
  const { heading } = useApp((s) => s.quran.design);
  const heads: { id: QuranDesign['heading']; label: string }[] = [{ id: 'band', label: t('Band') }, { id: 'frame', label: t('Frame') }, { id: 'window', label: t('Window with a picture') }];
  return <Designs wide label={t('Heading of a surah')} options={heads.map((o) => ({ ...o, picture: <Heading s={18} design={o.id} /> }))} value={heading} onChange={(x) => choose({ heading: x })} />;
}
/** All of them, for the page where the designs of the app are chosen. */
export function QuranDesigns() {
  return (
    <>
      <Section title={t('Quran player')}><PlayerDesigns /></Section>
      <Section title={t('Number of a surah')}><NumberDesigns /></Section>
      <Section title={t('Heading of a surah')}><HeadingDesigns /></Section>
    </>
  );
}

const styles = StyleSheet.create({
  number: { width: 42, height: 44, alignItems: 'center', justifyContent: 'center' },
  band: { borderRadius: 20, paddingVertical: 14, paddingHorizontal: 52, minHeight: 96, justifyContent: 'center', overflow: 'hidden' },
  arches: { position: 'absolute', top: '50%', marginTop: -7 },
  frame: { paddingVertical: 15, paddingHorizontal: 46, minHeight: 100, justifyContent: 'center' },
  three: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  design: { borderWidth: 2, borderRadius: 18, padding: 10, gap: 8, alignItems: 'center' },
  picture: { minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 24 },
});

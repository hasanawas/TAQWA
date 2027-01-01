// Choosing between the designs of a part of the app, each shown as a small picture.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { t } from '../i18n';
import { DESIGNS, type Design } from '../lib/design.ts';
import { patch, useApp } from '../state/store';
import { useTheme } from '../theme';
import { archPath, Door } from './Arch';
import { Counting } from './Beads';
import { Icon } from './Icon';
import { Lattice } from './Lattice';
import { Scene } from './Scene';
import { Press, Section, Txt } from './ui';

/** One row of pictures to choose from. */
function Designs<K extends keyof Design>({ part, title, show, style }: { part: K; title: string; show: (id: Design[K]) => ReactNode; style?: object }) {
  const { c } = useTheme();
  const now = useApp((s) => s.design[part]);
  return (
    <Section title={title} style={style}>
      <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.row}>
        {DESIGNS[part].map((o) => {
          const on = now === o.id;
          return (
            <Press key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={t(o.label)} onPress={() => patch('design', { [part]: o.id } as Partial<Design>)} style={styles.one}>
              <View style={[styles.frame, { borderColor: on ? c.primary : 'transparent' }]}>
                <View style={[styles.picture, { backgroundColor: c.wall }]}>{show(o.id)}</View>
                {on && <View style={[styles.check, { backgroundColor: c.primary, borderColor: c.bg }]}><Icon name="check" size={13} color={c.onPrimary} /></View>}
              </View>
              <Txt kind="tiny" center most={1.3} color={on ? c.text : c.soft}>{t(o.label)}</Txt>
            </Press>
          );
        })}
      </View>
    </Section>
  );
}

export function TasbihDesign() {
  const { c } = useTheme();
  const { tasbih, bead } = useApp((s) => s.design);
  const made = tasbih === 'beads' || tasbih === 'counter';
  return (
    <>
      <Designs part="tasbih" title={t('Shape')} style={{ marginTop: 4 }} show={(id) => (
        <>
          <Counting design={id} bead={bead} size={76} count={12} target={id === 'beads' || id === 'rays' ? 17 : 33} />
          {id !== 'beads' && id !== 'rays' && <View style={[StyleSheet.absoluteFill, styles.middle]}><Txt kind="number" most={1} size={id === 'number' ? 36 : id === 'counter' ? 15 : 20} color={c.onWall}>12</Txt></View>}
        </>
      )} />
      {made && <Designs part="bead" title={t('Made of')} show={(id) => <Counting design="beads" bead={id} size={76} count={4} target={11} />} />}
    </>
  );
}

/** The top of the first page, very small. */
function SkyPicture({ id }: { id: Design['sky'] }) {
  const { c } = useTheme();
  return (
    <Svg width={76} height={76} viewBox="0 0 76 76" aria-hidden>
      {id === 'window' ? (
        <>
          <Path d={archPath(46, 58, 15, 18)} fill={c.tone('#A7C4AE')} />
          <Circle cx={46} cy={42} r={6} fill={c.gold} />
          <Path d="M15 54C28 47 44 50 61 52V76H15Z" fill={c.wallRaised} />
        </>
      ) : id === 'dial' ? (
        <>
          <Circle cx={38} cy={38} r={27} fill="none" stroke={c.wallRaised} strokeWidth={5} />
          <Path d="M11 38A27 27 0 0 1 65 38" fill="none" stroke={c.onWallSoft} strokeWidth={5} strokeLinecap="round" />
          <Circle cx={57} cy={19} r={6} fill={c.gold} />
        </>
      ) : null}
      <Rect x={id === 'plain' ? 12 : 25} y={id === 'window' ? 61 : id === 'dial' ? 35 : 32} width={id === 'plain' ? 52 : 26} height={id === 'plain' ? 12 : 6} rx={3} fill={c.onWall} />
    </Svg>
  );
}

export function PageDesigns() {
  const { c } = useTheme();
  return (
    <>
      <Designs part="sky" title={t('Top of the first page')} show={(id) => <SkyPicture id={id} />} />
      <Designs part="mark" title={t('Marking a prayer')} show={(id) => <View style={{ flexDirection: 'row', gap: 4 }}><Door shape={id} size={40} onWall mark="done" /><Door shape={id} size={40} onWall /></View>} />
      <Designs part="pattern" title={t('Pattern on dark areas')} show={(id) => <Lattice pattern={id} height={170} strength={0.55} />} />
      <Designs part="more" title={t('The page More')} show={(id) => (id === 'pictures' ? <View style={styles.pair}><Scene scene="qibla" width={33} /><Scene scene="calendar" width={33} /></View> : id === 'icons' ? <View style={styles.pair}><Icon name="compass" size={28} color={c.onWall} /><Icon name="moon" size={28} color={c.onWall} /></View> : <Icon name="rows" size={42} color={c.onWall} />)} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, marginHorizontal: -4 },
  one: { width: '33.33%', alignItems: 'center', gap: 5, paddingHorizontal: 2 },
  frame: { borderWidth: 2, borderRadius: 22, padding: 3 },
  picture: { width: 90, height: 90, borderRadius: 17, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', top: -5, end: -5, width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  pair: { flexDirection: 'row', gap: 6 },
});

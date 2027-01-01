// Choosing between the designs of the app, each shown as a small picture.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { t } from '../i18n';
import { DESIGNS, type Design } from '../lib/design.ts';
import { patch, useApp } from '../state/store';
import { useTheme } from '../theme';
import { archPath, Door } from './Arch';
import { Counting } from './Beads';
import { Designs } from './Designs';
import { Icon } from './Icon';
import { Lattice } from './Lattice';
import { QiblaDial } from './QiblaDial';
import { Scene } from './Scene';
import { Part, Txt } from './ui';

type LookProps<K extends keyof Design> = { part: K; title: string; show: (id: Design[K]) => ReactNode };
/** One part of the app with its designs. */
function Choose<K extends keyof Design>({ part, title, show }: LookProps<K>) {
  const value = useApp((s) => s.design[part]);
  return <Designs ground="wall" label={title} options={DESIGNS[part].map((o) => ({ id: o.id, label: t(o.label), picture: show(o.id) }))} value={value} onChange={(id) => patch('design', { [part]: id } as Partial<Design>)} />;
}
const Look = <K extends keyof Design>({ first, ...rest }: LookProps<K> & { first?: boolean }) => <Part title={rest.title} first={first}><Choose {...rest} /></Part>;

export function TasbihDesign() {
  const { c } = useTheme();
  const { tasbih, bead } = useApp((s) => s.design);
  const made = tasbih === 'beads' || tasbih === 'counter';
  return (
    <>
      <Look first part="tasbih" title={t('Shape')} show={(id) => (
        <>
          <Counting design={id} bead={bead} size={72} count={12} target={id === 'beads' || id === 'rays' ? 17 : 33} />
          {id !== 'beads' && id !== 'rays' && <View style={[StyleSheet.absoluteFill, styles.middle]}><Txt kind="number" most={1} size={id === 'number' ? 34 : id === 'counter' ? 14 : 19} color={c.onWall}>12</Txt></View>}
        </>
      )} />
      {made && <Look part="bead" title={t('Made of')} show={(id) => <Counting design="beads" bead={id} size={72} count={4} target={11} />} />}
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

export const FirstPageDesigns = () => (
  <>
    <Look first part="sky" title={t('Top of the page')} show={(id) => <SkyPicture id={id} />} />
    <Look part="mark" title={t('Marking a prayer')} show={(id) => <View style={{ flexDirection: 'row', gap: 4 }}><Door shape={id} size={36} onWall mark="done" /><Door shape={id} size={36} onWall /></View>} />
  </>
);
export const QiblaDesigns = () => <Choose part="qibla" title={t('Look of the compass')} show={(id) => <QiblaDial small design={id} size={74} bearing={38} />} />;
export function AppDesigns() {
  const { c } = useTheme();
  return (
    <>
      <Look first part="pattern" title={t('Pattern on dark areas')} show={(id) => <Lattice pattern={id} height={170} strength={0.55} />} />
      <Look part="more" title={t('The page More')} show={(id) => (id === 'pictures' ? <View style={styles.pair}><Scene scene="qibla" width={31} /><Scene scene="calendar" width={31} /></View> : id === 'icons' ? <View style={styles.pair}><Icon name="compass" size={28} color={c.onWall} /><Icon name="moon" size={28} color={c.onWall} /></View> : <Icon name="rows" size={40} color={c.onWall} />)} />
    </>
  );
}

const styles = StyleSheet.create({
  middle: { alignItems: 'center', justifyContent: 'center' },
  pair: { flexDirection: 'row', gap: 6 },
});

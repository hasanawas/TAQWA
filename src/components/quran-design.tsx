// What people can choose about the look of the Quran pages, each with a preview.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { rtl, t } from '../i18n';
import { PAPERS, paperOf, type Paper } from '../lib/colors.ts';
import { framePath, khatam, type QuranDesign } from '../lib/quran-design.ts';
import { meantBy, surahs } from '../state/quran';
import { get, patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { archPath } from './Arch';
import { Designs } from './Designs';
import { Lattice } from './Lattice';
import { MiniPlayer } from './player-look';
import { SurahName } from './SurahName';
import { SurahWindow } from './SurahWindow';
import { Part, Txt } from './ui';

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
  // The space before a dot does not break, so that no line begins with one.
  const line = (...parts: string[]) => parts.filter(Boolean).join('\u00a0· ');
  const words = (name: string, strong: string, soft: string, size = 50) => (
    <View style={{ alignItems: 'center', gap: 3 }}>
      <SurahName s={s} size={size} most={200} color={name} />
      {!rtl() && <Txt kind="tiny" center color={strong} style={{ fontFamily: F.medium }}>{line(x.en, meantBy(x))}</Txt>}
      <Txt kind="tiny" center color={soft} style={rtl() ? undefined : { marginTop: -2 }}>{line(t('{n} ayahs', { n: x.count }), x.type === 'meccan' ? t('Makkah') : t('Madinah'))}</Txt>
    </View>
  );
  if (design === 'frame') return <Framed>{words(c.dark ? c.gold : c.primary, c.text, c.soft)}</Framed>;
  if (design === 'window') {
    return (
      <View style={{ alignItems: 'center', gap: 10 }}>
        <SurahWindow s={s} width={118} />
        {words(c.dark ? c.gold : c.primary, c.text, c.soft, 54)}
      </View>
    );
  }
  return (
    <View style={[styles.band, { backgroundColor: c.wall }]}>
      <Lattice height={150} strength={0.16} />
      <Arches side="left" />
      {words(c.gold, c.onWall, c.onWallSoft)}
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

/** A small page of the Quran on one of the papers. */
function MiniPage({ paper }: { paper: Paper }) {
  const theme = useTheme();
  const c = paper === 'app' ? theme.c : paperOf(theme.color, paper);
  // The lines of a page: words, and a mark at the end of an ayah.
  const line = (i: number, ...words: (number | 'end')[]) => (
    <View key={i} style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 3, height: 7 }}>
      {words.map((w, k) => <View key={k} style={w === 'end' ? { width: 6, height: 6, borderRadius: 3, borderWidth: 1.2, borderColor: c.dark ? c.gold : c.primary } : { width: w, height: 3, borderRadius: 2, backgroundColor: c.text }} />)}
    </View>
  );
  return (
    <View style={[styles.page, { backgroundColor: c.bg, borderColor: c.line }]}>
      <View style={{ height: 11, borderRadius: 4, backgroundColor: c.wall, alignItems: 'center', justifyContent: 'center', marginBottom: 3 }}><View style={{ width: 22, height: 2.5, borderRadius: 2, backgroundColor: c.gold }} /></View>
      {[line(0, 14, 9, 20), line(1, 22, 'end', 17), line(2, 11, 19, 12), line(3, 16, 8, 'end', 12), line(4, 24, 15)]}
    </View>
  );
}

export function PaperDesigns() {
  const { paper } = useApp((s) => s.quran.design);
  return <Designs label={t('Color of the page')} options={PAPERS.map((o) => ({ id: o.id, label: t(o.label), picture: <MiniPage paper={o.id} /> }))} value={paper} onChange={(x) => choose({ paper: x })} />;
}
export function PlayerDesigns() {
  const { player } = useApp((s) => s.quran.design);
  const looks: { id: QuranDesign['player']; label: string }[] = [{ id: 'window', label: t('Picture') }, { id: 'words', label: t('Words') }, { id: 'star', label: t('Star shape') }];
  return <Designs label={t('Look of the player')} options={looks.map((o) => ({ ...o, picture: <MiniPlayer look={o.id} /> }))} value={player} onChange={(x) => choose({ player: x })} />;
}
export function NumberDesigns() {
  const { number } = useApp((s) => s.quran.design);
  const marks: { id: QuranDesign['number']; label: string }[] = [{ id: 'arch', label: t('Arch') }, { id: 'star', label: t('Star shape') }, { id: 'plain', label: t('Plain') }];
  return <Designs label={t('Number of a surah')} options={marks.map((o) => ({ ...o, picture: <Numbered n={36} mark={o.id} /> }))} ground="page" value={number} onChange={(x) => choose({ number: x })} />;
}
export function HeadingDesigns() {
  const { heading } = useApp((s) => s.quran.design);
  const heads: { id: QuranDesign['heading']; label: string }[] = [{ id: 'band', label: t('Band') }, { id: 'frame', label: t('Frame') }, { id: 'window', label: t('Window with a picture') }];
  return <Designs wide label={t('Heading of a surah')} options={heads.map((o) => ({ ...o, picture: <Heading s={71} design={o.id} /> }))} value={heading} onChange={(x) => choose({ heading: x })} />;
}
/** All of them, for the page where the designs of the app are chosen. */
export function QuranDesigns() {
  return (
    <>
      <Part first title={t('Color of the page')}><PaperDesigns /></Part>
      <Part title={t('Quran player')}><PlayerDesigns /></Part>
      <Part title={t('Number of a surah')}><NumberDesigns /></Part>
      <Part title={t('Heading of a surah')}><HeadingDesigns /></Part>
    </>
  );
}

const styles = StyleSheet.create({
  page: { width: 76, height: 84, borderRadius: 12, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 9, gap: 4 },
  number: { width: 42, height: 44, alignItems: 'center', justifyContent: 'center' },
  band: { borderRadius: 20, paddingVertical: 14, paddingHorizontal: 52, minHeight: 96, justifyContent: 'center', overflow: 'hidden' },
  arches: { position: 'absolute', top: '50%', marginTop: -7 },
  frame: { paddingVertical: 15, paddingHorizontal: 46, minHeight: 100, justifyContent: 'center' },
});

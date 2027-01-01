// The bar that plays the Quran, and how it is played.
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { t } from '../i18n';
import type { Ayah } from '../lib/quran.ts';
import { clock, type Ending } from '../lib/recite.ts';
import { COLUMN, useMenu, useSize } from '../native/size';
import { pauseOrPlay, setListen, stepAyah, stopReciting, usePassed, usePieces, useRecital, voiceOf, VOICES, type VoiceId } from '../state/recite';
import { refText, surahName, surahs } from '../state/quran';
import { patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { Icon } from './Icon';
import { SurahWindow } from './SurahWindow';
import { Choice, IconBtn, Pick, Press, Row, Section, Sheet, Toggle, Txt } from './ui';

/** What is heard, on every page. A tap on the name opens the player. */
export function RecitalBar({ low }: { /** The bar stands at the very bottom of the screen. */ low?: boolean }) {
  const { c, scale } = useTheme();
  const insets = useSafeAreaInsets();
  const now = useRecital();
  const speed = useApp((s) => s.quran.listen.speed);
  // On a narrow screen or with large letters the name has a line of its own.
  const narrow = useSize().width / scale < 350;
  // On a computer it floats above the foot of the page.
  const wide = useMenu() !== 'bottom';
  const [settings, setSettings] = useState(false);
  if (!now) return null;
  return (
    <View style={[{ backgroundColor: c.wall, paddingBottom: low && !wide ? Math.max(6, insets.bottom) : 6, paddingTop: 8, paddingHorizontal: 8 }, wide && styles.floating]}>
      <Passed at={now.at} voice={now.voice} />
      <View style={[styles.row, narrow && { flexWrap: 'wrap', justifyContent: 'center' }]}>
        <Press onPress={() => router.push('/player')} accessibilityLabel={t('{ayah} is recited. Open the player', { ayah: refText(now.at) })} style={[styles.name, narrow && { flexBasis: '100%' }]}>
          <SurahWindow s={now.at.s} width={34} edge />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt kind="strong" color={c.onWall} numberOfLines={1} most={1.3}>{surahName(now.at.s)}</Txt>
            <Txt kind="tiny" color={c.onWallSoft} numberOfLines={now.failed ? 2 : 1} most={1.3} accessibilityLiveRegion="polite">
              {now.failed ? t('It could not be loaded. Check your internet') : t('Ayah {a} of {all}', { a: now.at.a, all: surahs[now.at.s - 1].count })}
            </Txt>
          </View>
        </Press>
        {/* Players look the same everywhere: back on the left, forward on the right. */}
        <View style={[styles.row, { direction: 'ltr' }]}>
          <IconBtn icon="rewind" filled size={20} color={c.onWall} label={t('Ayah before')} onPress={() => stepAyah(-1)} />
          <PlayBtn size={46} />
          <IconBtn icon="fast-forward" filled size={20} color={c.onWall} label={t('Next ayah')} onPress={() => stepAyah(1)} />
        </View>
        <Press onPress={() => setSettings(true)} accessibilityLabel={t('Speed {n}, voice and more', { n: times(speed) })} style={styles.speed}>
          <Txt kind="number" size={14.5} most={1.2} color={c.onWall}>{times(speed)}</Txt>
        </Press>
        <IconBtn icon="x" size={20} color={c.onWallSoft} label={t('Stop listening')} onPress={() => stopReciting()} />
      </View>
      <Sheet open={settings} onClose={() => setSettings(false)} title={t('Listening')}><Listening /></Sheet>
    </View>
  );
}

/** How far the surah is, as a thin line on the edge of the bar. */
function Passed({ at, voice }: { at: Ayah; voice: VoiceId }) {
  const { c } = useTheme();
  const pieces = usePieces(at.s, voice);
  const passed = usePassed(pieces, at);
  const last = pieces?.[pieces.length - 1];
  return (
    <View style={[styles.passed, { direction: 'ltr', backgroundColor: `${c.onWallSoft}38` }]} aria-hidden>
      <View style={{ width: `${last ? Math.min(100, (passed / (last.start + last.long)) * 100) : 0}%`, height: 2.5, backgroundColor: c.gold }} />
    </View>
  );
}

/** "1.5×" */
export const times = (speed: number) => `${speed}×`;
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function PlayBtn({ size, onPlay }: { size: number; /** Begins when nothing is recited yet. */ onPlay?: () => void }) {
  const { c } = useTheme();
  const now = useRecital();
  return (
    <Press onPress={now ? pauseOrPlay : onPlay} accessibilityLabel={now?.playing ? t('Pause') : t('Play')} feel="push" style={{ width: size, height: size, borderRadius: size, alignItems: 'center', justifyContent: 'center', backgroundColor: c.gold }}>
      {now?.waiting ? <ActivityIndicator color={c.onGold} /> : <Icon name={now?.playing ? 'pause' : 'play'} filled size={Math.round(size * 0.43)} color={c.onGold} />}
    </Press>
  );
}

export function VoicePick({ onDone }: { onDone?: () => void }) {
  const voice = useApp((s) => s.quran.listen.voice);
  return <Pick options={VOICES.map((v) => ({ id: v.id as string, label: t(v.name) }))} value={voiceOf(voice).id} onChange={(id) => { setListen({ voice: id }); onDone?.(); }} />;
}
export function SpeedPick() {
  const speed = useApp((s) => s.quran.listen.speed);
  return (
    <>
      <Choice label={t('Speed')} options={SPEEDS.map((id) => ({ id, label: times(id) }))} value={speed} onChange={(x) => setListen({ speed: x })} />
      <Txt kind="small" style={{ marginTop: 8 }}>{speed < 1 ? t('Slower, to follow each letter.') : speed > 1 ? t('Faster, to go over what you know.') : t('As it was recited.')}</Txt>
    </>
  );
}
export function RepeatPick() {
  const { repeat, end } = useApp((s) => s.quran.listen);
  return (
    <>
      <Section title={t('When the surah is over')} style={{ marginTop: 0 }}>
        <Pick<Ending> options={[{ id: 'on', label: t('Go on to the next surah') }, { id: 'again', label: t('Play the surah again') }, { id: 'surah', label: t('Stop') }, { id: 'page', label: t('Stop after each page') }]} value={end} onChange={(x) => setListen({ end: x })} />
      </Section>
      <Section title={t('Each ayah')}>
        <Choice label={t('Each ayah')} options={[{ id: 1, label: t('Once') }, { id: 3, label: t('3 times') }, { id: 5, label: t('5 times') }, { id: 10, label: t('10 times') }]} value={repeat} onChange={(x) => setListen({ repeat: x })} />
        <Txt kind="small" style={{ marginTop: 8 }}>{t('Hearing an ayah again and again helps you learn it by heart.')}</Txt>
      </Section>
    </>
  );
}

/** Everything about listening in one panel, for the bar. */
export function Listening() {
  const { c } = useTheme();
  const light = useApp((s) => s.quran.listen.light);
  const printed = useApp((s) => s.quran.printed);
  return (
    <>
      <Section title={t('Speed')} style={{ marginTop: 0 }}><SpeedPick /></Section>
      <Section title={t('Voice')}><VoicePick /></Section>
      <View style={{ height: 28 }} />
      <RepeatPick />
      <View style={{ height: 14 }} />
      <Row title={t('Light up what is recited')} hint={printed ? t('The gold moves along, letter by letter') : t('Word by word here, letter by letter in the printed mushaf')} right={<Toggle label={t('Light up what is recited')} on={light} onChange={(on) => setListen({ light: on })} />} />
      {!printed && <Row icon="book-open" title={t('Follow it in the printed mushaf')} onPress={() => patch('quran', { printed: true })} />}
      <Txt kind="tiny" color={c.soft} style={{ marginTop: 10, fontFamily: F.text }}>{t('All voices are published by the King Fahd Complex in Madinah. A program found the moment of each letter, so the light can be a little early or late.')}</Txt>
    </>
  );
}

/** How far the surah is. A finger or a mouse can take it to another place. */
export function Scrub({ value, all, onGo }: { value: number; all: number; onGo: (second: number) => void }) {
  const { c } = useTheme();
  const [width, setWidth] = useState(0);
  const [held, setHeld] = useState<number | null>(null);
  const at = held ?? value;
  const share = all ? Math.min(1, at / all) : 0;
  const second = (x: number) => Math.min(all, Math.max(0, (x / Math.max(1, width)) * all));
  const hold = (x: number) => setHeld(second(x));
  const drop = (x: number) => { setHeld(null); onGo(second(x)); };
  const pan = usePanGesture({
    minDistance: 0,
    enabled: all > 0,
    onBegin: (e) => { 'worklet'; scheduleOnRN(hold, e.x); },
    onUpdate: (e) => { 'worklet'; scheduleOnRN(hold, e.x); },
    onFinalize: (e) => { 'worklet'; scheduleOnRN(drop, e.x); },
  });
  const step = (by: number) => onGo(Math.min(all - 1, Math.max(0, value + by)));
  return (
    // The line runs from left to right in every language, as the buttons under it do.
    <View style={{ direction: 'ltr', alignSelf: 'stretch' }}>
      <GestureDetector gesture={pan} touchAction="pan-y">
        <View
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)} collapsable={false} style={{ height: 44, justifyContent: 'center' }}
          accessible accessibilityRole="adjustable" accessibilityLabel={t('Place in the surah')} accessibilityValue={{ text: `${clock(at)} / ${clock(all)}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 15 : -15)}
        >
          <View style={{ height: 5, borderRadius: 3, backgroundColor: `${c.onWallSoft}40`, overflow: 'hidden' }}>
            <View style={{ height: 5, width: `${share * 100}%`, backgroundColor: c.gold }} />
          </View>
          <View style={[styles.knob, { left: share * Math.max(0, width - 16), backgroundColor: c.gold, transform: [{ scale: held === null ? 1 : 1.4 }] }]} />
        </View>
      </GestureDetector>
      <View style={[styles.row, { justifyContent: 'space-between', marginTop: -6 }]}>
        <Txt kind="number" size={13} color={c.onWallSoft}>{clock(at)}</Txt>
        <Txt kind="number" size={13} color={c.onWallSoft}>{all ? clock(all) : ''}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  floating: { alignSelf: 'center', width: '94%', maxWidth: COLUMN - 40, marginBottom: 18, borderRadius: 20, paddingHorizontal: 12, paddingBottom: 8, paddingTop: 10, overflow: 'hidden' },
  name: { flex: 1, minWidth: 0, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 6 },
  passed: { position: 'absolute', top: 0, left: 0, right: 0, height: 2.5 },
  speed: { minWidth: 46, height: 44, alignItems: 'center', justifyContent: 'center' },
  knob: { position: 'absolute', width: 16, height: 16, borderRadius: 8 },
});

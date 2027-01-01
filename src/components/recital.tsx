// The bar that plays the Quran, and how it is played.
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../i18n';
import { useSize } from '../native/size';
import { getReady, pauseOrPlay, setListen, stepAyah, stopReciting, useRecital, voiceOf, VOICES } from '../state/recite';
import { refText } from '../state/quran';
import { patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { Icon } from './Icon';
import { Btn, Choice, IconBtn, Pick, Press, Row, Section, Sheet, Toggle, Txt } from './ui';

export function RecitalBar({ onOpen, low }: { /** Shows the ayah that is heard. */ onOpen?: () => void; /** The bar stands at the very bottom of the screen. */ low?: boolean }) {
  const { c, scale } = useTheme();
  const insets = useSafeAreaInsets();
  const now = useRecital();
  // On a narrow screen or with large letters the name has a line of its own.
  const narrow = useSize().width / scale < 350;
  const [settings, setSettings] = useState(false);
  if (!now) return null;
  return (
    <View style={{ backgroundColor: c.wall, paddingBottom: low ? Math.max(6, insets.bottom) : 6, paddingTop: 6, paddingHorizontal: 8 }}>
      <View style={[styles.row, narrow && { flexWrap: 'wrap', justifyContent: 'center' }]}>
        <Press onPress={() => (onOpen ? onOpen() : setSettings(true))} accessibilityLabel={t('{ayah} is recited. Show it', { ayah: refText(now.at) })} style={[styles.name, narrow && { flexBasis: '100%' }]}>
          <Txt kind="strong" color={c.onWall} numberOfLines={1} most={1.3}>{refText(now.at)}</Txt>
          <Txt kind="tiny" color={c.onWallSoft} numberOfLines={now.failed ? 2 : 1} most={1.3} accessibilityLiveRegion="polite">
            {now.failed ? t('It could not be loaded. Check your internet') : t(voiceOf(now.voice).name)}
          </Txt>
        </Press>
        {/* Players look the same everywhere: back on the left, forward on the right. */}
        <View style={[styles.row, { direction: 'ltr' }]}>
          <IconBtn icon="skip-back" filled size={20} color={c.onWall} label={t('Ayah before')} onPress={() => stepAyah(-1)} />
          <Press onPress={pauseOrPlay} accessibilityLabel={now.playing ? t('Pause') : t('Play')} style={[styles.play, { backgroundColor: c.gold }]}>
            {now.waiting ? <ActivityIndicator color={c.onGold} /> : <Icon name={now.playing ? 'pause' : 'play'} filled size={20} color={c.onGold} />}
          </Press>
          <IconBtn icon="skip-forward" filled size={20} color={c.onWall} label={t('Next ayah')} onPress={() => stepAyah(1)} />
        </View>
        <IconBtn icon="sliders-horizontal" size={21} color={c.onWallSoft} label={t('How it is recited')} onPress={() => setSettings(true)} />
        <IconBtn icon="x" size={20} color={c.onWallSoft} label={t('Stop listening')} onPress={stopReciting} />
      </View>
      <Sheet open={settings} onClose={() => setSettings(false)} title={t('Listening')}><Listening /></Sheet>
    </View>
  );
}

export function Listening() {
  const { c } = useTheme();
  const listen = useApp((s) => s.quran.listen);
  const printed = useApp((s) => s.quran.printed);
  return (
    <>
      <Section title={t('Voice')} style={{ marginTop: 0 }}>
        <Pick options={VOICES.map((v) => ({ id: v.id as string, label: t(v.name) }))} value={voiceOf(listen.voice).id} onChange={(voice) => setListen({ voice })} />
      </Section>
      <Section title={t('Speed')}>
        <Choice label={t('Speed')} options={[{ id: 0.75, label: t('Slow') }, { id: 1, label: t('As recited') }, { id: 1.25, label: t('Faster') }]} value={listen.speed} onChange={(speed) => setListen({ speed })} />
      </Section>
      <Section title={t('Each ayah')}>
        <Choice label={t('Each ayah')} options={[{ id: 1, label: t('Once') }, { id: 3, label: t('3 times') }, { id: 5, label: t('5 times') }, { id: 10, label: t('10 times') }]} value={listen.repeat} onChange={(repeat) => setListen({ repeat })} />
        <Txt kind="small" style={{ marginTop: 8 }}>{t('Hearing an ayah again and again helps you learn it by heart.')}</Txt>
      </Section>
      <View style={{ height: 14 }} />
      <Row title={t('Light up what is recited')} hint={printed ? t('The gold moves along, letter by letter') : t('Word by word here, letter by letter in the printed mushaf')} right={<Toggle label={t('Light up what is recited')} on={listen.light} onChange={(light) => setListen({ light })} />} />
      {!printed && <Row icon="book-open" title={t('Follow it in the printed mushaf')} onPress={() => patch('quran', { printed: true })} />}
      <Row title={t('Go on to the next page')} hint={t('Until you stop it')} right={<Toggle label={t('Go on to the next page')} on={listen.goOn} onChange={(goOn) => setListen({ goOn })} />} />
      <Txt kind="tiny" color={c.soft} style={{ marginTop: 10, fontFamily: F.text }}>{t('All voices are published by the King Fahd Complex in Madinah. A program found the moment of each letter, so the light can be a little early or late.')}</Txt>
    </>
  );
}

/** Opens a place in the Quran and recites from there. In the Quran tab, so that people find it. */
export function ListenRow({ onBegin }: { onBegin: () => void }) {
  const voice = useApp((s) => s.quran.listen.voice);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Row icon="play" title={t('Listen and follow')} hint={t('The letters light up as {name} recites', { name: t(voiceOf(voice).name) })} onPress={() => { getReady(); setOpen(true); }} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Listen and follow')}>
        <Btn title={t('Begin where I read')} icon="play" onPress={() => { setOpen(false); onBegin(); }} style={{ marginBottom: 18 }} />
        <Listening />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  play: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});

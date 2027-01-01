import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon } from '../../../components/Icon';
import { KnowBtn } from '../../../components/kids';
import { Move } from '../../../components/turning';
import { Arabic, IconBtn, Page, Press, Txt } from '../../../components/ui';
import { rtl, t } from '../../../i18n';
import { formsOf, LETTERS } from '../../../lib/kids.ts';
import { useSize } from '../../../native/size';
import { refText } from '../../../state/quran';
import { useWord } from '../../../state/kids';
import { useTheme } from '../../../theme';

const AT = { alone: { label: 'Alone' }, begin: { label: 'At the beginning' }, middle: { label: 'In the middle' }, end: { label: 'At the end' } };

export default function LetterPage() {
  const { n } = useLocalSearchParams<{ n: string }>();
  const i = Math.min(LETTERS.length, Math.max(1, Number(n) || 1)) - 1;
  return <One key={i} i={i} />;
}

function One({ i }: { i: number }) {
  const { c } = useTheme();
  const l = LETTERS[i];
  const word = useWord(l.word);
  const go = (to: number) => router.replace(`/kids/letter/${to + 1}` as Href);
  return (
    <Page
      title={rtl() ? l.called : `${l.latin} · ${l.called}`}
      footer={
        <View style={styles.foot}>
          <Move icon="arrow-left" label={t('The letter before')} off={i === 0} onPress={() => go(i - 1)} />
          <View style={{ flex: 1 }}><KnowBtn id={`letter/${i}`} /></View>
          <Move icon="arrow-right" label={t('Next letter')} off={i === LETTERS.length - 1} onPress={() => go(i + 1)} />
        </View>
      }
    >
      <Pad letter={l.ar} />
      <Press onPress={word.say} accessibilityLabel={t('Hear the word {word}', { word: l.quran })} style={[styles.word, { backgroundColor: c.wall }]}>
        <View style={[styles.play, { backgroundColor: c.gold }]}>
          {word.state === 'waiting' ? <ActivityIndicator color={c.onGold} /> : <Icon name="speaker-high" size={24} color={c.onGold} />}
        </View>
        <View style={{ flex: 1 }}>
          {!rtl() && <Txt kind="strong" size={18} color={c.onWall}>{t(l.en)}</Txt>}
          <Txt kind="small" color={c.onWallSoft} accessibilityLiveRegion="polite">{word.state === 'failed' ? t('It could not be loaded. Check your internet') : t('A word in {ayah}', { ayah: refText({ s: l.word[0], a: l.word[1] }) })}</Txt>
        </View>
        <Arabic font="quran" size={30} line={2.4} color={c.onWall}>{l.quran}</Arabic>
      </Press>
      <Txt kind="heading" accessibilityRole="header" style={{ marginTop: 22, marginBottom: 8 }}>{t('How it looks in a word')}</Txt>
      <View style={[styles.forms, { direction: 'rtl' }]}>
        {formsOf(l).map((f) => (
          <View key={f.at} style={[styles.form, { backgroundColor: c.tint }]}>
            <Arabic font="arabicBold" center size={32} line={1.8} color={c.onTint}>{f.ar}</Arabic>
            <Txt kind="tiny" center>{t(AT[f.at].label)}</Txt>
          </View>
        ))}
      </View>
    </Page>
  );
}

/** The letter, large and pale, to go over with a finger. */
function Pad({ letter }: { letter: string }) {
  const { c } = useTheme();
  const size = Math.min(300, useSize().width - 40);
  const [lines, setLines] = useState<string[]>([]);
  const pen = useRef('');
  const at = (e: GestureResponderEvent) => `${e.nativeEvent.locationX.toFixed(1)} ${e.nativeEvent.locationY.toFixed(1)}`;
  const begin = (e: GestureResponderEvent) => {
    // A dot is a very short line.
    pen.current = `M${at(e)}l0.1 0`;
    setLines((all) => [...all, pen.current]);
  };
  const draw = (e: GestureResponderEvent) => {
    pen.current += `L${at(e)}`;
    const now = pen.current;
    setLines((all) => [...all.slice(0, -1), now]);
  };
  return (
    <View style={{ alignItems: 'center' }}>
      <View
        accessible
        accessibilityLabel={t('Write the letter with your finger')}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={begin}
        onResponderMove={draw}
        style={[{ width: size, height: size, borderRadius: 24, overflow: 'hidden', backgroundColor: c.sunken }, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none', cursor: 'crosshair' } as object)]}
      >
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Arabic font="arabicBold" center size={size * 0.5} line={1.8} color={c.tone(c.dark ? '#2C5A48' : '#C3D6C6')}>{letter}</Arabic>
        </View>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={size} height={size}>
            {lines.map((d, i) => <Path key={i} d={d} fill="none" stroke={c.dark ? c.gold : c.primary} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />)}
          </Svg>
        </View>
      </View>
      <View style={styles.under}>
        <Txt kind="small" style={{ flex: 1 }}>{t('Go over the letter with your finger.')}</Txt>
        <IconBtn icon="eraser" label={t('Wipe it clean')} color={lines.length ? c.primary : c.faint} onPress={() => setLines([])} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  under: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', marginTop: 4 },
  word: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, marginTop: 10 },
  play: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  forms: { flexDirection: 'row', gap: 8 },
  form: { flex: 1, borderRadius: 16, paddingBottom: 10, paddingHorizontal: 4, alignItems: 'center' },
});

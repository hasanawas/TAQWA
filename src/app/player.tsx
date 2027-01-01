import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components/Icon';
import { Lattice } from '../components/Lattice';
import { StarLook, WindowLook, WordsLook } from '../components/player-look';
import { PlayerDesigns } from '../components/quran-design';
import { PlayBtn, RepeatPick, Scrub, SpeedPick, times, VoicePick } from '../components/recital';
import { StatusInk } from '../components/StatusInk';
import { SurahName } from '../components/SurahName';
import { Bar, IconBtn, Pick, Press, Sheet, Txt } from '../components/ui';
import { rtl, t } from '../i18n';
import { useSize } from '../native/size';
import { surahName, surahs, toggleLiked } from '../state/quran';
import { getReady, goTo, recite, sleepIn, stepAyah, stepSurah, usePassed, usePieces, useRecital, useSleep, voiceOf } from '../state/recite';
import { useApp } from '../state/store';
import { F, useTheme } from '../theme';

type Panel = 'voice' | 'speed' | 'repeat' | 'sleep' | 'look';
const MINUTES = [5, 10, 15, 30, 45, 60];

/** The Quran as in a music player: one surah, with everything for listening in reach. */
export default function Player() {
  const { c } = useTheme();
  const { height, width } = useSize();
  const insets = useSafeAreaInsets();
  const now = useRecital();
  const q = useApp((s) => s.quran);
  const [panel, setPanel] = useState<Panel | null>(null);
  const voice = voiceOf(now?.voice ?? q.listen.voice);
  const at = now?.at ?? q.heard ?? { s: 1, a: 1 };
  const surah = surahs[at.s - 1];
  const pieces = usePieces(at.s, voice.id);
  const passed = usePassed(pieces, at);
  const last = pieces?.[pieces.length - 1];
  const whole = last ? last.start + last.long : 0;
  const until = useSleep();
  const liked = q.liked.includes(at.s);
  const close = () => setPanel(null);
  useEffect(() => getReady(), []);
  const go = (by: 1 | -1) => (now ? stepSurah(by) : recite({ s: Math.min(114, Math.max(1, at.s + by)), a: 1 }));
  // The picture gives way on a small phone, so that the buttons stay in sight.
  const high = Math.min(290, Math.max(104, height * (height < 620 ? 0.18 : height < 760 ? 0.25 : 0.31)));
  const small = height < 700;
  const look = q.design.player;
  const share = whole ? passed / whole : 0;
  const again = q.listen.repeat > 1 || q.listen.end !== 'on';
  return (
    <View style={{ flex: 1, backgroundColor: c.wall }}>
      <StatusInk onWall />
      <Lattice height={height * 0.5} strength={0.1} />
      <Bar color={c.onWall} title={t('Listening')} right={<>
        <IconBtn icon="palette" color={c.onWall} label={t('Look of the player')} onPress={() => setPanel('look')} />
        <IconBtn icon="heart" filled={liked} color={liked ? c.gold : c.onWall} label={liked ? t('Remove {name} from your favourites', { name: surahName(at.s) }) : t('Keep {name} as a favourite', { name: surahName(at.s) })} onPress={() => toggleLiked(at.s)} />
      </>} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        {look === 'words' ? <WordsLook at={at} height={high * 1.12 + (small ? 42 : 0)} /> : look === 'star' ? <StarLook s={at.s} share={share} height={high} /> : <WindowLook s={at.s} share={share} height={high} />}
        <View style={{ alignItems: 'center', gap: 2 }}>
          {(look === 'window' || (look === 'words' && !small)) && <SurahName s={at.s} size={small ? 42 : 54} most={width - 80} color={c.gold} />}
          {(!rtl() || (look === 'words' && small)) && <Txt kind="heading" size={22} center color={c.onWall}>{surahName(at.s)}</Txt>}
          <Txt center color={c.onWallSoft} accessibilityLiveRegion="polite">{now?.failed ? t('It could not be loaded. Check your internet') : t('Ayah {a} of {all}', { a: at.a, all: surah.count })}</Txt>
        </View>
        <Press onPress={() => setPanel('voice')} accessibilityLabel={t('Voice: {name}. Change it', { name: t(voice.name) })} style={[styles.voice, { borderColor: `${c.onWallSoft}66` }]}>
          <Txt kind="strong" color={c.onWall} style={{ flexShrink: 1 }}>{t(voice.name)}</Txt>
          <Icon name="caret-down" size={15} color={c.onWallSoft} />
        </Press>
        <View style={styles.across}><Scrub value={passed} all={whole} onGo={(x) => { if (pieces) goTo(pieces, x); }} /></View>
        {/* Players look the same everywhere: back on the left, forward on the right. */}
        <View style={[styles.across, styles.buttons, { direction: 'ltr' }]}>
          <IconBtn icon="skip-back" filled size={28} color={c.onWall} label={t('Surah before')} onPress={() => go(-1)} style={styles.step} />
          <IconBtn icon="rewind" filled size={25} color={c.onWall} label={t('Ayah before')} onPress={() => (now ? stepAyah(-1) : recite(at))} style={styles.step} />
          <PlayBtn size={74} onPlay={() => recite(at)} />
          <IconBtn icon="fast-forward" filled size={25} color={c.onWall} label={t('Next ayah')} onPress={() => (now ? stepAyah(1) : recite(at))} style={styles.step} />
          <IconBtn icon="skip-forward" filled size={28} color={c.onWall} label={t('Next surah')} onPress={() => go(1)} style={styles.step} />
        </View>
        <View style={[styles.across, styles.tools]}>
          <Tool text={times(q.listen.speed)} label={t('Speed')} on={q.listen.speed !== 1} onPress={() => setPanel('speed')} />
          <Tool icon="repeat" label={t('Repeat')} on={again} onPress={() => setPanel('repeat')} />
          <Tool icon="timer" label={until ? t('{n} min left', { n: until }) : t('Sleep timer')} on={!!until} onPress={() => setPanel('sleep')} />
          <Tool icon="book-open-text" label={t('Read along')} onPress={() => router.dismissTo(`/reader?s=${at.s}&a=${at.a}`)} />
        </View>
      </ScrollView>
      <Sheet open={panel === 'look'} onClose={close} title={t('Look of the player')}><PlayerDesigns /></Sheet>
      <Sheet open={panel === 'voice'} onClose={close} title={t('Voice')}><VoicePick onDone={close} /></Sheet>
      <Sheet open={panel === 'speed'} onClose={close} title={t('Speed')}><SpeedPick /></Sheet>
      <Sheet open={panel === 'repeat'} onClose={close} title={t('Repeat')}><RepeatPick /></Sheet>
      <Sheet open={panel === 'sleep'} onClose={close} title={t('Sleep timer')}>
        <Txt kind="small" style={{ marginBottom: 6 }}>{t('The recitation stops by itself, once the ayah is over.')}</Txt>
        <Pick options={[{ id: '0', label: t('Off') }, ...MINUTES.map((n) => ({ id: String(n), label: t('After {n} minutes', { n }) }))]} value={until ? '' : '0'} onChange={(id) => { sleepIn(+id || null); close(); }} />
      </Sheet>
    </View>
  );
}

function Tool({ icon, text, label, on, onPress }: { icon?: IconName; text?: string; label: string; on?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const color = on ? c.gold : c.onWall;
  return (
    <Press onPress={onPress} accessibilityLabel={text ? `${label}, ${text}` : label} style={styles.tool}>
      <View style={{ height: 28, justifyContent: 'center' }}>{icon ? <Icon name={icon} size={25} color={color} /> : <Txt kind="number" size={19} most={1.2} color={color}>{text}</Txt>}</View>
      <Txt kind="tiny" center most={1.3} color={on ? c.gold : c.onWallSoft} style={{ fontFamily: F.medium }}>{label}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'space-evenly', gap: 14 },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 22, borderWidth: 1, paddingHorizontal: 18 },
  // On a wide screen the line of time and the buttons stay together in the middle.
  across: { width: '100%', maxWidth: 440 },
  buttons: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  step: { width: 52, height: 52 },
  tools: { flexDirection: 'row', justifyContent: 'space-between' },
  tool: { flex: 1, minHeight: 60, alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 3 },
});

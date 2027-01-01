import { usePathname } from 'expo-router';
import { memo, useEffect, useEffectEvent, useState } from 'react';
import { AppState, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rtl, t } from '../i18n';
import { copyText, shareText } from '../native/share';
import { dealHadith, hadithAsText, HADITHS, hadithSource, wantsHadith, type HadithItem } from '../state/daily';
import { flip, get, patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { Lattice } from './Lattice';
import { Scene } from './Scene';
import { Arabic, Btn, Choice, Cover, IconBtn, Txt } from './ui';

/** When a hadith greets the person: a choice for the settings and for the greeting itself. */
export function OpeningChoice() {
  const opening = useApp((s) => s.hadith.opening);
  return (
    <Choice
      label={t('A hadith when the app opens')}
      value={opening}
      onChange={(id) => patch('hadith', { opening: id })}
      options={[{ id: 'always', label: t('Every time') }, { id: 'day', label: t('Once a day') }, { id: 'off', label: t('Never') }]}
    />
  );
}

let begun = false;
/** Someone who only looked away for a moment is not greeted again. */
const AWAY = 30 * 60 * 1000;

/**
 * A hadith that greets the person when the app opens. It stays away when a reminder, the widget or
 * a link has opened another page, because then the person came for something else.
 * The frame draws itself again when a panel changes, and must not draw this one with it.
 */
export const Opening = memo(function Opening() {
  const path = usePathname();
  const home = path === '/' || path === '';
  const [h, setH] = useState<HadithItem | null>(() => (!begun && home && wantsHadith() ? dealHadith() : null));
  useEffect(() => {
    begun = true;
  }, []);
  const back = useEffectEvent((away: number) => {
    if (away >= AWAY && home && !h && wantsHadith()) setH(dealHadith());
  });
  useEffect(() => {
    let left = 0;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        if (left) back(Date.now() - left);
        left = 0;
      } else left ||= Date.now();
    });
    return () => sub.remove();
  }, []);
  return h && home ? <Greeting h={h} onClose={() => setH(null)} /> : null;
});

function Greeting({ h, onClose }: { h: HadithItem; onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const arabic = useApp((s) => s.hadith.arabic);
  const saved = useApp((s) => s.hadith.saved);
  const [choosing, setChoosing] = useState(false);
  const [copied, setCopied] = useState(false);
  const i = HADITHS.indexOf(h);
  const on = saved.includes(i);
  // It counts as seen once it is on the screen.
  useEffect(() => {
    patch('hadith', { turn: get().hadith.turn + 1, shown: Date.now() });
  }, [h]);
  return (
    <Cover onClose={onClose}>
      <View accessibilityViewIsModal aria-modal role="dialog" aria-label={t(h.title)} style={{ flex: 1, backgroundColor: c.wall, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 14, paddingHorizontal: 16 }}>
        <Lattice height={520} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.middle, { flexGrow: 1, justifyContent: 'center' }]}>
          <View style={[styles.door, { backgroundColor: c.wallRaised }]}>
            <View style={{ alignItems: 'center', gap: 10 }}>
              <Scene scene="hadith" width={72} edge />
              <Txt kind="heading" center accessibilityRole="header" color={c.onWall} style={{ paddingHorizontal: 34 }}>{t(h.title)}</Txt>
            </View>
            {rtl() && h.ctx ? <Txt kind="small" center color={c.onWallSoft}>{t(h.ctx)}</Txt> : null}
            {(arabic || rtl()) && <Arabic size={25} line={2} center color={c.onWall}>{h.ar}</Arabic>}
            {!rtl() && (
              <View style={{ gap: 6 }}>
                {h.ctx ? <Txt kind="small" center color={c.onWallSoft}>{h.ctx}</Txt> : null}
                <Txt size={18} center color={c.onWall}>{h.en}</Txt>
              </View>
            )}
            <Txt kind="small" center color={c.onWallSoft} style={{ fontFamily: F.strong }}>{hadithSource(h)}</Txt>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14 }}>
              <IconBtn icon="bookmark-simple" filled={on} color={on ? c.gold : c.onWall} label={on ? t('Take out of saved') : t('Save this hadith')} onPress={() => patch('hadith', { saved: flip(saved, i) })} />
              <IconBtn icon={copied ? 'check' : 'copy'} color={copied ? c.gold : c.onWall} label={t('Copy')} onPress={() => void copyText(hadithAsText(h)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })} />
              <IconBtn icon="share-network" color={c.onWall} label={t('Share')} onPress={() => void shareText(hadithAsText(h))} />
            </View>
          </View>
        </ScrollView>
        <Btn kind="gold" title={t('Continue')} onPress={onClose} style={[styles.middle, { marginTop: 14 }]} />
        {choosing ? <View style={[styles.middle, { marginTop: 12 }]}><OpeningChoice /></View> : <Btn kind="wall" title={t('How often should a hadith greet you?')} onPress={() => setChoosing(true)} style={{ minHeight: 44, paddingVertical: 6, marginTop: 6 }} />}
      </View>
    </Cover>
  );
}

const styles = StyleSheet.create({
  middle: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  door: { borderTopLeftRadius: 170, borderTopRightRadius: 170, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, paddingTop: 46, paddingBottom: 16, paddingHorizontal: 22, gap: 18 },
});

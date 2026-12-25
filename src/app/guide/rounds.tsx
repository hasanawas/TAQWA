import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundsPlan } from '../../components/RoundsPlan';
import { StatusInk } from '../../components/StatusInk';
import { useArrowKeys } from '../../components/turning';
import { Btn, goBack, IconBtn, Press, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { oneMore, roundsNow, SEVEN, type Rounds } from '../../lib/rounds.ts';
import { clockText, deviceZone } from '../../lib/time.ts';
import { useAwake } from '../../native/awake';
import { knock, tick } from '../../native/haptics';
import { useSize } from '../../native/size';
import { nowMs, use24, useMinutes } from '../../state/clock';
import { get, patch, useApp } from '../../state/store';
import { F, useTheme } from '../../theme';

export default function CountRounds() {
  const { of } = useLocalSearchParams<{ of?: string }>();
  return <Counter key={of} first={of === 'sai' ? 'sai' : 'tawaf'} />;
}

const nothing = () => {};

/** Counts the seven rounds in Makkah. The whole page is the button, because there is no hand free to look for one. */
function Counter({ first }: { first: Rounds }) {
  useAwake();
  const { c, fs } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useSize();
  const h24 = use24();
  const [of, setOf] = useState(first);
  const now = useMinutes();
  const saved = useApp((s) => s.rounds[of]);
  const done = roundsNow(saved, now);
  const n = done.length;
  const full = n === SEVEN;
  const tawaf = of === 'tawaf';
  const add = useCallback(() => {
    const next = oneMore(get().rounds[of], nowMs());
    if (next === get().rounds[of]) return;
    if (next.length === SEVEN) knock();
    else tick();
    patch('rounds', { [of]: next });
  }, [of]);
  useArrowKeys(nothing, add);

  const hint = tawaf
    ? full ? t("Now cover your shoulders, pray two rak'ahs and drink Zamzam. Then go to Safa.")
      : n ? t('Tap when you are back at the line of the Black Stone.')
        : t('Begin at the line of the Black Stone, with the Kaaba on your left. Tap anywhere when you are back there.')
    : full ? t('You are on Marwah. Now cut your hair, and your Umrah is complete.')
      : n % 2 ? t('Now walk back to Safa, and tap when you are there.')
        : n ? t('Now walk to Marwah, and tap when you are there.')
          : t('Begin on Safa. Tap anywhere when you have reached Marwah.');
  const last = n ? t('The last one was at {time}', { time: clockText(done[n - 1], deviceZone(), h24).join(' ').trim() }) : ' ';
  const plan = Math.max(tawaf ? 160 : 230, Math.min(width - 48, 340, (height - insets.top - insets.bottom - 170 - fs(170)) * (tawaf ? 1 : 1.3)));
  return (
    <View style={{ flex: 1, backgroundColor: c.wall, paddingTop: insets.top + 6 }}>
      <StatusInk onWall />
      <View style={styles.bar}>
        <IconBtn icon="arrow-left" label={t('Back')} color={c.onWall} onPress={goBack} />
        <Txt kind="heading" color={c.onWall} accessibilityRole="header" numberOfLines={1} most={1.4}>{tawaf ? t('Tawaf') : t("Sa'i")}</Txt>
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <Press quiet onPress={full ? undefined : add} accessibilityState={{ disabled: full }} accessibilityLabel={t('One round finished. {n} of {all} so far', { n, all: SEVEN })} style={styles.area}>
          <RoundsPlan of={of} done={n} width={plan} />
          <View style={{ alignItems: 'center', gap: 4 }} accessibilityLiveRegion="polite">
            <Txt kind="number" center size={46} most={1.3} color={full ? c.gold : c.onWall}>{t('{n} of {all}', { n, all: SEVEN })}</Txt>
            <Txt center color={c.onWall} style={{ maxWidth: 330 }}>{hint}</Txt>
            <Txt kind="small" center color={c.onWallSoft}>{last}</Txt>
          </View>
        </Press>
      </ScrollView>
      <View style={[styles.foot, { paddingBottom: insets.bottom + 18 }]}>
        {full && (tawaf ? <Btn kind="gold" title={t("Count the sa'i")} onPress={() => setOf('sai')} /> : <Btn kind="gold" title={t('Close')} onPress={goBack} />)}
        <View style={styles.pair}>
          <Small text={t('Undo')} label={t('Take one back')} off={!n} onPress={() => patch('rounds', { [of]: done.slice(0, -1) })} />
          <Small text={t('Restart')} label={t('Start again from zero')} off={!n} onPress={() => patch('rounds', { [of]: [] })} />
        </View>
      </View>
    </View>
  );
}

function Small({ text, label, off, onPress }: { text: string; label: string; off: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press onPress={onPress} disabled={off} accessibilityLabel={label} style={[styles.small, { backgroundColor: c.wallRaised }]}>
      <Txt kind="small" color={c.onWall} most={1.4} style={{ fontFamily: F.strong }}>{text}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 },
  area: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-evenly', gap: 12, paddingHorizontal: 24, paddingVertical: 8 },
  foot: { gap: 12, paddingHorizontal: 20, paddingTop: 8 },
  pair: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  small: { minHeight: 48, borderRadius: 24, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
});

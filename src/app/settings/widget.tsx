import { useEffect, useId, useMemo, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { HomeWidget } from '../../components/HomeWidget';
import { NoPlace } from '../../components/NoPlace';
import { Box, Btn, Choice, Note, Page, Row, Section, Txt } from '../../components/ui';
import { t } from '../../i18n';
import type { WidgetLook } from '../../lib/widget.ts';
import { useSize } from '../../native/size';
import { askToBeExact, mayBeExact } from '../../native/sync';
import { addWidget, canAddWidget, HAS_WIDGET, type WidgetKind } from '../../native/widget';
import { useNow, useTicks } from '../../state/clock';
import { patch, useApp } from '../../state/store';
import { widgetOf } from '../../state/widget';
import { useTheme } from '../../theme';

const LOOKS: { id: WidgetLook; label: string }[] = [
  { id: 'emerald', label: 'Emerald' },
  { id: 'phone', label: 'Like my phone' },
  { id: 'clear', label: 'See-through' },
];
const KINDS: { id: WidgetKind; title: string; hint: string }[] = [
  { id: 'next', title: 'A small window', hint: 'The next prayer' },
  { id: 'day', title: 'The five prayers', hint: 'A door lights up when you mark its prayer' },
];

export default function WidgetSettings() {
  const now = useNow();
  const { widget: look, widgetLeft: countdown } = useApp((s) => s.look);
  const [exact, setExact] = useState(true);
  useEffect(() => {
    const read = () => void mayBeExact().then(setExact);
    read();
    const back = AppState.addEventListener('change', (state) => state === 'active' && read());
    return () => back.remove();
  }, []);
  if (!now) return <NoPlace title={t('Home screen widget')} />;
  return (
    <Page title={t('Home screen widget')}>
      <Txt style={{ marginTop: 6, marginBottom: 16 }}>{t('See the next prayer at a glance. It makes no sound, and you do not have to open the app.')}</Txt>
      <HomeScreen />
      <Section title={t('Look')}>
        <Choice label={t('Look')} options={LOOKS.map((o) => ({ ...o, label: t(o.label) }))} value={look} onChange={(widget) => patch('look', { widget })} />
      </Section>
      <Section title={t('What it shows')}>
        <Choice label={t('What it shows')} options={[{ id: 1, label: t('Time left') }, { id: 0, label: t('Time of the prayer') }]} value={countdown ? 1 : 0} onChange={(id) => patch('look', { widgetLeft: id === 1 })} />
        {HAS_WIDGET && countdown && !exact && (
          <>
            <Note>{t('Your phone does not let Taqwa act on the exact minute yet. Until it does, the widget shows the time of the prayer.')}</Note>
            <Btn kind="soft" title={t('Allow exact times')} onPress={() => void askToBeExact()} style={{ marginTop: 10 }} />
          </>
        )}
      </Section>
      {HAS_WIDGET ? (
        <Section title={t('Put it on your home screen')}>
          {canAddWidget() && <Box>{KINDS.map((k, i) => (
            <Row key={k.id} first={i === 0} title={t(k.title)} hint={t(k.hint)} right={<Btn kind="soft" title={t('Add')} label={`${t('Add')}: ${t(k.title)}`} onPress={() => void addWidget(k.id)} style={{ minHeight: 44, paddingVertical: 8, paddingHorizontal: 20 }} />} />
          ))}</Box>}
          <Txt kind="small" style={{ marginTop: 10 }}>{t('You can also hold an empty place on your home screen, choose Widgets and look for Taqwa. Hold a widget to make it larger or smaller.')}</Txt>
        </Section>
      ) : (
        <Note>{Platform.OS === 'web' ? t('The widget is part of the Android app. This is what it looks like there.') : t('The widget works on Android phones so far.')}</Note>
      )}
    </Page>
  );
}

/** A piece of a home screen, with both widgets on it as they are now. */
function HomeScreen() {
  const { c } = useTheme();
  const width = Math.min(useSize().width - 40, 380);
  const ms = useTicks(useReducedMotion());
  // The marks, names and settings the widget shows are all part of the state.
  const s = useApp((x) => x);
  const minute = Math.floor(ms / 60_000);
  const plan = useMemo(() => widgetOf(s, minute * 60_000, 1), [s, minute]);
  const id = useId().replace(/:/g, '');
  const app = Math.min(50, (width - 200) / 2);
  if (!plan) return null;
  return (
    <View style={{ width, alignSelf: 'center', borderRadius: 28, overflow: 'hidden' }}>
      <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 350 340" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.dark ? '#0B1F2A' : '#7FAFA6'} />
              <Stop offset="1" stopColor={c.dark ? '#24463C' : '#F0DDB4'} />
            </LinearGradient>
          </Defs>
          <Rect width={350} height={340} fill={`url(#${id})`} />
          <Path d="M0 262C70 214 128 236 190 252S300 216 350 236V340H0Z" fill={c.dark ? '#1B392F' : '#D9BC86'} />
          <Path d="M0 306C90 262 170 292 230 296S320 272 350 278V340H0Z" fill={c.dark ? '#122A22' : '#C5A268'} />
        </Svg>
      </View>
      <View style={styles.screen}>
        <HomeWidget plan={plan} ms={ms} width={width - 24} height={142} />
        <View style={styles.below}>
          <HomeWidget plan={plan} ms={ms} width={148} height={158} />
          <View style={styles.apps}>
            {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: '50%', alignItems: 'center' }}><View style={[styles.app, { width: app, height: app }]} /></View>)}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 12, gap: 14 },
  below: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  apps: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', rowGap: 22, paddingHorizontal: 6 },
  app: { borderRadius: 16, backgroundColor: '#FFFFFF52' },
});

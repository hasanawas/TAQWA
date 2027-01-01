import { useAwake } from '../../native/awake';
import { useSize } from '../../native/size';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Door } from '../../components/Arch';
import { Counting } from '../../components/Beads';
import { TasbihDesign } from '../../components/design';
import { DhikrForm, DhikrList, ThisDhikr } from '../../components/dhikr';
import { Icon, type IconName } from '../../components/Icon';
import { Lattice } from '../../components/Lattice';
import { StatusInk } from '../../components/StatusInk';
import { Arabic, Cover, Press, Sheet, Txt } from '../../components/ui';
import { rtl, t } from '../../i18n';
import { AFTER_PRAYER, type Dhikr } from '../../lib/dhikr.ts';
import { beat, dhikrById, restart, targetOf, undo } from '../../state/tasbih';
import { useApp } from '../../state/store';
import { F, useTheme } from '../../theme';

type Panel = 'list' | 'this' | 'form' | 'design' | null;

export default function Tasbih() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useSize();
  const tasbih = useApp((s) => s.tasbih);
  const design = useApp((s) => s.design);
  const [panel, setPanel] = useState<Panel>(null);
  const [editing, setEditing] = useState<Dhikr | undefined>();
  const [dark, setDark] = useState(false);
  const still = useReducedMotion();
  const pop = useSharedValue(1);
  const d = dhikrById(tasbih, tasbih.current);
  const target = targetOf(tasbih, d);
  const guided = tasbih.step >= 0;
  const full = target > 0 && tasbih.count >= target;
  const allDone = guided && full && tasbih.step === AFTER_PRAYER.length - 1;
  const size = Math.min(Math.min(width, 440) - 56, Math.max(height < 620 ? 192 : 230, height - insets.top - 500));

  useEffect(() => {
    if (!still && tasbih.count) pop.value = withSequence(withTiming(1.07, { duration: 60 }), withTiming(1, { duration: 130 }));
  }, [tasbih.count, still, pop]);
  // On a computer the space bar counts too.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); beat(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const number = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <View style={{ flex: 1, backgroundColor: c.wall, paddingTop: insets.top + 8 }}>
      <StatusInk onWall />
      <Lattice height={420} />
      <View style={styles.top}>
        <Press onPress={() => setPanel('list')} style={[styles.pick, { backgroundColor: c.wallRaised }]} accessibilityLabel={t('Choose what to count. Now: {name}', { name: guided ? t('After the prayer') : t(d.tr) })}>
          <Txt kind="small" color={c.onWall} numberOfLines={1} style={{ fontFamily: F.strong, flexShrink: 1 }}>{guided ? t('After the prayer') : t(d.tr)}</Txt>
          <Icon name="caret-down" size={14} color={c.onWallSoft} />
        </Press>
        <View style={{ flex: 1 }} />
        <Round icon="palette" label={t('Design of the tasbih')} onPress={() => setPanel('design')} />
        <Round icon="moon" label={t('Count in the dark')} onPress={() => setDark(true)} />
        <Round icon="sliders-horizontal" label={t('Change this dhikr')} onPress={() => setPanel('this')} />
      </View>

      <Press quiet onPress={beat} accessibilityLabel={t('Count {name}. {n} counted', { name: t(d.tr), n: tasbih.count })} style={styles.area}>
        {guided && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {AFTER_PRAYER.map((id, i) => <Door key={id} size={26} onWall mark={i < tasbih.step || allDone ? 'done' : undefined} open={i === tasbih.step} />)}
          </View>
        )}
        <View style={{ gap: 4, alignItems: 'center', paddingHorizontal: 22 }}>
          {d.ar ? <Arabic center size={d.ar.length > 70 ? 23 : d.ar.length > 34 ? 28 : 36} line={1.75} color={c.onWall}>{d.ar}</Arabic> : <Txt kind="title" center color={c.onWall}>{t(d.tr)}</Txt>}
          {d.ar && d.tr && d.ar.length < 70 && !rtl() ? <Txt center kind="strong" color={c.onWall}>{t(d.tr)}</Txt> : null}
          {d.en && t(d.en) !== t(d.tr) ? <Txt center kind="small" color={c.onWallSoft}>{t(d.en)}</Txt> : null}
        </View>
        <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, design.tasbih === 'counter' && { paddingBottom: size * 0.05 }]}>
          <View style={StyleSheet.absoluteFill}><Counting design={design.tasbih} bead={design.bead} size={size} count={tasbih.count} target={target} /></View>
          <Animated.View style={number}><Txt kind="number" size={size * (design.tasbih === 'number' ? 0.46 : design.tasbih === 'counter' ? 0.18 : 0.25) * (tasbih.count > 999 ? 0.72 : 1)} center color={c.onWall}>{String(tasbih.count)}</Txt></Animated.View>
          <Txt kind="small" center color={design.tasbih === 'window' ? c.onWall : c.onWallSoft} style={design.tasbih === 'counter' && { marginTop: -size * 0.015 }}>
            {allDone ? t('Complete') : target ? t('of {n}', { n: target }) + (tasbih.rounds && !guided ? ` · ${t('round {n}', { n: tasbih.rounds + (full ? 0 : 1) })}` : '') : t('No limit')}
          </Txt>
        </View>
        <View style={{ minHeight: 40, paddingHorizontal: 30 }}><Txt kind="small" center color={c.onWallSoft} accessibilityLiveRegion="polite">
          {allDone ? tasbih.after.join() !== '33,33,34' ? t('May Allah accept it.') : t('May Allah accept it. To make a hundred another way, say each 33 times and then “La ilaha illallahu wahdahu la sharika lah…” once.') : guided && full ? t('Tap to go on to {name}', { name: t(dhikrById(tasbih, AFTER_PRAYER[tasbih.step + 1]).tr) }) : tasbih.count === 0 && !tasbih.rounds ? t('Tap anywhere to count') : ''}
        </Txt></View>
      </Press>

      <View style={styles.bottom}>
        <Round icon="arrow-counter-clockwise" label={t('Take one back')} text={t('Undo')} onPress={undo} />
        <Round icon="target" label={t('How many in a round')} text={target ? String(target) : '∞'} onPress={() => setPanel('this')} />
        <Round icon="repeat" label={t('Start again from zero')} text={t('Restart')} onPress={restart} />
      </View>

      <Sheet open={panel === 'list'} onClose={() => setPanel(null)} title={t('What do you want to count?')}>
        <DhikrList onDone={() => setPanel(null)} onAdd={() => { setEditing(undefined); setPanel('form'); }} />
      </Sheet>
      <Sheet open={panel === 'this'} onClose={() => setPanel(null)} title={t(d.tr) || t('This dhikr')}>
        <ThisDhikr d={d} guided={guided} onEdit={() => { setEditing(d); setPanel('form'); }} onDone={() => setPanel(null)} />
      </Sheet>
      <Sheet open={panel === 'design'} onClose={() => setPanel(null)} title={t('Design of the tasbih')}><TasbihDesign /></Sheet>
      <Sheet open={panel === 'form'} onClose={() => setPanel(null)} title={editing ? t('Change your dhikr') : t('Add your own')}>
        <DhikrForm key={editing?.id ?? 'new'} d={editing} onDone={() => setPanel(null)} />
      </Sheet>
      {dark && <Cover onClose={() => setDark(false)}><InTheDark count={tasbih.count} target={target} name={t(d.tr)} onExit={() => setDark(false)} /></Cover>}
    </View>
  );
}

function Round({ icon, label, text, onPress }: { icon: IconName; label: string; text?: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={label} style={[text ? styles.pill : styles.round, { backgroundColor: c.wallRaised }]}>
      <Icon name={icon} size={20} color={c.onWall} />
      {text ? <Txt kind="small" most={1.15} color={c.onWall} style={{ fontFamily: F.strong }}>{text}</Txt> : null}
    </Press>
  );
}

/** Nearly black, so it does not disturb anyone at night. The vibration tells when a round is full. */
function InTheDark({ count, target, name, onExit }: { count: number; target: number; name: string; onExit: () => void }) {
  useAwake();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Press quiet onPress={beat} accessibilityLabel={t('Count {name}. {n} counted', { name, n: count })} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Txt kind="number" size={64} color="#5C5236">{String(count)}</Txt>
        <Txt kind="small" color="#4A4A45">{target ? t('{name}, {n}', { name, n: target }) : name}</Txt>
      </Press>
      <Press onPress={onExit} style={{ alignSelf: 'center', minHeight: 52, justifyContent: 'center', paddingHorizontal: 24, marginBottom: insets.bottom + 12 }}>
        <Txt kind="small" color="#77776F">{t('Turn the light back on')}</Txt>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, borderRadius: 22, paddingHorizontal: 17, flexShrink: 1 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', gap: 8, minHeight: 46, borderRadius: 23, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  area: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly', paddingTop: 14 },
  bottom: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10, paddingHorizontal: 12, paddingBottom: 18 },
});

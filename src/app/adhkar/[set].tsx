import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { CountArch, DuaActions, DuaForm, DuaLook, DuaText } from '../../components/dua';
import { Icon } from '../../components/Icon';
import { SetWindow } from '../../components/SetWindow';
import { StatusInk } from '../../components/StatusInk';
import { Btn, Choice, goBack, IconBtn, Press, Progress, Row, Sheet, Stepper, Toggle, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import { END, minutesFor, SETS, stepsOf, wholeSet, type Dua, type SetId } from '../../lib/duas.ts';
import { useAwake } from '../../native/awake';
import { useNames, useNow } from '../../state/clock';
import { ADHKAR, asDua, keepSaid, roundNow, saidIn, nameOfDua, sayOnce, SET_NAMES, TOPICS, useSet } from '../../state/duas';
import { flip, get, patch, useApp } from '../../state/store';
import { F, useTheme } from '../../theme';

export default function AdhkarPage() {
  const params = useLocalSearchParams<{ set: string; at?: string }>();
  const set = SETS.find((x) => x === params.set) ?? 'morning';
  return <Steps key={set} set={set} at={params.at} />;
}

/** A set of duas, one at a time. */
function Steps({ set, at }: { set: SetId; at?: string }) {
  useAwake();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const names = useNames();
  const now = useNow();
  // The morning or prayer this belongs to stays the same while someone is busy
  // with it, also when the next prayer comes in. After a pause it follows the clock.
  const latest = roundNow(set, now);
  const [round, setRound] = useState(latest);
  const touched = useRef(0);
  const { steps, all, full, more } = useSet(set, round);
  const said = useApp((s) => saidIn(s, set, round.key));
  const goOn = useApp((s) => s.duas.goOn);
  // The dua on show, and where it stood, in case it gets hidden.
  const [here, setHere] = useState(() => ({ id: at ?? said?.at ?? '', i: 0 }));
  const [panel, setPanel] = useState<'list' | 'look' | 'this' | 'form' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const found = here.id === END ? steps.length : steps.findIndex((d) => d.id === here.id);
  const i = found < 0 ? Math.min(here.i, steps.length) : found;
  const d: Dua | undefined = steps[i];
  const counts = said?.counts ?? {};
  const part = d ? Math.min(1, (counts[d.id] ?? 0) / d.n) : 0;

  const go = useCallback((to: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    touched.current = Date.now();
    if (to < 0) return;
    if (to >= steps.length) {
      setHere({ id: END, i: to });
      keepSaid(set, round.key, { at: END, done: true });
    } else {
      setHere({ id: steps[to].id, i: to });
      keepSaid(set, round.key, { at: steps[to].id });
    }
  }, [steps, set, round.key]);
  const say = useCallback(() => {
    if (!d || timer.current) return;
    touched.current = Date.now();
    if (sayOnce(set, round.key, d) && goOn) timer.current = setTimeout(() => go(i + 1), 450);
  }, [d, set, round.key, goOn, go, i]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (latest.key === round.key || Date.now() - touched.current < 20 * 60_000) return;
    setRound(latest);
    setHere({ id: '', i: 0 });
  }, [latest, round.key]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || document.querySelector('[role=dialog]')) return;
      if (e.key === 'ArrowRight') go(i + 1);
      if (e.key === 'ArrowLeft') go(i - 1);
      if (e.code === 'Space' && (e.target === document.body || (e.target as HTMLElement).tabIndex < 0)) { e.preventDefault(); say(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, say, i]);

  const title = set === 'prayer' && round.prayer ? t('After {prayer}', { prayer: names[round.prayer] }) : t(SET_NAMES[set].title);
  const restart = () => {
    keepSaid(set, round.key, { counts: {}, at: steps[0]?.id });
    setHere({ id: '', i: 0 });
  };
  // From the short form to the rest: to the first dua that has not been said yet.
  const theRest = () => {
    const s = get().duas;
    const next = stepsOf(set, wholeSet(set, { adhkar: ADHKAR, topics: TOPICS, mine: s.mine.map(asDua) }, true, round.prayer), s.hidden, s.times);
    patch('duas', { full: [...s.full, set] });
    const first = next.find((x) => (counts[x.id] ?? 0) < x.n) ?? next[0];
    keepSaid(set, round.key, { at: first.id });
    setHere({ id: first.id, i: next.indexOf(first) });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusInk />
      <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
        <IconBtn icon="arrow-left" label={t('Back')} onPress={goBack} />
        <View style={{ flex: 1 }}>
          <Txt kind="strong" numberOfLines={1} accessibilityRole="header" style={{ fontFamily: F.title, fontSize: 18 }}>{title}</Txt>
          <Txt kind="tiny">{d ? t('{n} of {all}', { n: i + 1, all: steps.length }) : count(steps.length, '1 dua', '{n} duas')}</Txt>
        </View>
        <IconBtn icon="list-checks" label={t('All duas of this set')} onPress={() => setPanel('list')} />
        <IconBtn icon="text-aa" label={t('Text size and lines')} onPress={() => setPanel('look')} />
      </View>
      <View style={{ paddingHorizontal: 20 }}><Progress value={steps.length ? (i + part) / steps.length : 0} height={4} /></View>

      {d ? (
        <>
          <Turning id={d.id} at={i} onTurn={(by) => go(i + by)}>
            <DuaText d={d} />
            <View style={{ marginTop: 18 }}>
              <DuaActions d={d} center><IconBtn icon="sliders-horizontal" color={c.soft} label={t('Change this dua')} onPress={() => setPanel('this')} /></DuaActions>
            </View>
          </Turning>
          <View style={[styles.foot, { borderTopColor: c.line, paddingBottom: insets.bottom + 12 }]}>
            <Move icon="arrow-left" label={t('The dua before')} off={i === 0} onPress={() => go(i - 1)} />
            <CountArch key={d.id} n={d.n} said={counts[d.id] ?? 0} width={height < 640 ? 74 : 92} onPress={say} />
            <Move icon="arrow-right" label={t('Next dua')} onPress={() => go(i + 1)} />
          </View>
        </>
      ) : (
        <ScrollView contentContainerStyle={[styles.end, { paddingBottom: insets.bottom + 24 }]}>
          <SetWindow set={set} width={150} />
          <Txt kind="title" center style={{ marginTop: 22 }}>{steps.length ? t('You have finished') : t('Nothing to say here')}</Txt>
          <Txt center color={c.soft} style={{ marginTop: 6, maxWidth: 300 }}>{steps.length ? t(SET_NAMES[set].end) : t('All duas of this set are hidden. Open the list to bring them back.')}</Txt>
          <View style={{ alignSelf: 'stretch', marginTop: 30, gap: 10 }}>
            <Btn title={t('Close')} onPress={goBack} />
            {more > 0 && steps.length > 0 && <Btn kind="soft" title={count(more, 'Go on with one more', 'Go on with {n} more')} onPress={theRest} />}
            {steps.length > 0 && <Btn kind="plain" title={t('Say them again')} onPress={restart} />}
          </View>
        </ScrollView>
      )}

      <Sheet open={panel === 'list'} onClose={() => setPanel(null)} title={title}>
        <TheList set={set} all={all} full={full} counts={counts} here={d?.id} onAdd={() => setPanel('form')} onPick={(id) => { setPanel(null); go(steps.findIndex((x) => x.id === id)); }} />
      </Sheet>
      <Sheet open={panel === 'look'} onClose={() => setPanel(null)} title={t('Text')}><DuaLook steps /></Sheet>
      <Sheet open={panel === 'this' && !!d} onClose={() => setPanel(null)} title={t('This dua')}>
        {d && <ThisDua set={set} d={d} all={all} onDone={() => setPanel(null)} />}
      </Sheet>
      <Sheet open={panel === 'form'} onClose={() => setPanel(null)} title={t('Add your own dua')}><DuaForm set={set} onDone={() => setPanel(null)} /></Sheet>
    </View>
  );
}

function Move({ icon, label, off, onPress }: { icon: 'arrow-left' | 'arrow-right'; label: string; off?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press accessibilityLabel={label} disabled={off} onPress={onPress} style={[styles.move, { backgroundColor: c.tint }]}>
      <Icon name={icon} size={22} color={c.onTint} />
    </Press>
  );
}

/** The page of one dua. It can also be swiped, and slides in from the side it comes from. */
function Turning({ id, at, onTurn, children }: { id: string; at: number; onTurn: (by: number) => void; children: React.ReactNode }) {
  const still = useReducedMotion();
  const motion = useApp((s) => s.look.motion) && !still;
  const x = useSharedValue(0);
  const last = useRef(at);
  useEffect(() => {
    const by = Math.sign(at - last.current);
    last.current = at;
    if (!motion || !by) return void x.set(0);
    x.set(by * 34);
    x.set(withTiming(0, { duration: 200 }));
  }, [id, at, motion, x]);
  const pan = usePanGesture({
    activeOffsetX: [-20, 20],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX * 0.35);
    },
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(e.translationX) > 64 || Math.abs(e.velocityX) > 550) scheduleOnRN(onTurn, e.translationX < 0 ? 1 : -1);
      x.set(withTiming(0, { duration: 160 }));
    },
  });
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }], opacity: 1 - Math.min(0.75, Math.abs(x.get()) / 60) }));
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View collapsable={false} style={{ flex: 1, overflow: 'hidden' }}>
        <Animated.View style={[{ flex: 1 }, move]}>
          <ScrollView key={id} showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>{children}</ScrollView>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function TheList({ set, all, full, counts, here, onPick, onAdd }: { set: SetId; all: Dua[]; full: boolean; counts: Record<string, number>; here?: string; onPick: (id: string) => void; onAdd: () => void }) {
  const { c } = useTheme();
  const { hidden, times, full: fulls } = useApp((s) => s.duas);
  const shown = stepsOf(set, all, hidden, times);
  return (
    <>
      <Choice label={t('Short or full')} value={full ? 'full' : 'short'} onChange={(v) => { if ((v === 'full') !== full) patch('duas', { full: flip(fulls, set) }); }} options={[{ id: 'short', label: t('Short') }, { id: 'full', label: t('Full') }]} />
      <Txt kind="small" style={{ marginTop: 10, marginBottom: 6 }}>{`${count(shown.length, '1 dua', '{n} duas')}, ${count(minutesFor(shown), 'about a minute', 'about {n} minutes')}. ${t('Switch off what you do not want to see.')}`}</Txt>
      {all.map((d, i) => {
        const on = !hidden.includes(`${set}/${d.id}`);
        const n = times[`${set}/${d.id}`] ?? d.n;
        const done = (counts[d.id] ?? 0) >= n;
        const name = nameOfDua(d);
        return (
          <View key={d.id} style={[styles.line, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
            <Press disabled={!on} onPress={() => onPick(d.id)} style={styles.lineBody}>
              <View style={{ width: 24, alignItems: 'center' }}>{done && on ? <Icon name="check" size={18} color={c.primary} /> : <Txt kind="tiny" color={here === d.id ? c.primary : c.soft}>{i + 1}</Txt>}</View>
              <View style={{ flex: 1 }}>
                <Txt numberOfLines={1} style={{ fontFamily: here === d.id ? F.strong : F.medium }}>{name}</Txt>
                <Txt kind="small" numberOfLines={1}>{`${n > 1 ? `${t('{n} times', { n })} · ` : ''}${d.title ? t('Your own') : d.ref}`}</Txt>
              </View>
            </Press>
            <Toggle label={t('Show {name}', { name: name.slice(0, 40) })} on={on} onChange={() => patch('duas', { hidden: flip(hidden, `${set}/${d.id}`) })} />
          </View>
        );
      })}
      <Btn title={t('Add your own dua')} kind="soft" icon="plus" onPress={onAdd} style={{ marginTop: 14 }} />
    </>
  );
}

function ThisDua({ set, d, all, onDone }: { set: SetId; d: Dua; all: Dua[]; onDone: () => void }) {
  const { times, hidden } = useApp((s) => s.duas);
  const key = `${set}/${d.id}`;
  const usual = all.find((x) => x.id === d.id)?.n ?? d.n;
  const setTimes = (n: number) => {
    const next = { ...times };
    if (n === usual) delete next[key];
    else next[key] = n;
    patch('duas', { times: next });
  };
  return (
    <>
      <Row first title={t('How many times')} hint={d.n === usual ? undefined : count(usual, 'In the hadith: once', 'In the hadith: {n} times')} right={<Stepper label={t('How many times')} value={d.n} min={1} max={1000} onChange={setTimes} />} />
      {d.title ? <Row icon="pencil-simple" title={t('Change the words')} onPress={() => { onDone(); router.push('/topics/mine'); }} /> : null}
      <Row arrow={false} icon="eye-slash" title={t('Leave it out of this set')} hint={t('You can bring it back in the list')} onPress={() => { patch('duas', { hidden: [...hidden, key] }); onDone(); }} />
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 8, gap: 2 },
  page: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 24 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 28, paddingTop: 12 },
  move: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  end: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingTop: 24 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  lineBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 58, paddingVertical: 8 },
});

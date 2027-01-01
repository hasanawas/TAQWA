// How a dua is shown, counted, changed and written.
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { rtl, source, t } from '../i18n';
import { passagesOf, SETS, type Dua, type SetId } from '../lib/duas.ts';
import { BASMALAH } from '../lib/quran.ts';
import { knock, tick } from '../native/haptics';
import { copyText, shareText } from '../native/share';
import { useDraft } from '../state/draft';
import { duaText, meaningOf, SET_NAMES, soundOf, toggleSavedDua } from '../state/duas';
import { flip, get, patch, useApp, type MyDua } from '../state/store';
import { F, useTheme } from '../theme';
import { archPath } from './Arch';
import { Icon } from './Icon';
import { Arabic, Btn, Card, Chip, Field, IconBtn, Press, Row, Stepper, Toggle, Txt } from './ui';

/** Short duas are centred. Longer ones are easier to follow from the side. */
export const isShort = (d: Dua) => (d.ar ?? '').replace(/[^\u0621-\u064a\u0671]/g, '').length < 90;

/** The words of a dua: what to do first, the Arabic, its sound, its meaning and what is known about it. */
export function DuaText({ d, center = isShort(d) }: { d: Dua; center?: boolean }) {
  const { c } = useTheme();
  const { arabicSize, showMeaning, showTransliteration } = useApp((s) => s.duas);
  const meaning = meaningOf(d);
  const sound = soundOf(d);
  const quran = useApp((s) => s.quran.font) === 'amiri' ? 'quran' : 'quranAlt';
  return (
    <View style={{ gap: 14 }}>
      {d.before ? <Txt center={center && !!d.ar} color={d.ar ? c.soft : c.text}>{t(d.before)}</Txt> : null}
      {d.q
        ? passagesOf(d).map((p) => (
          <View key={`${p.s}:${p.from}`}>
            {p.from === 1 && p.s !== 1 && p.s !== 9 && <Arabic font={quran} center size={Math.round(arabicSize * 0.82)} color={c.soft}>{BASMALAH}</Arabic>}
            <Arabic font={quran} center={center} size={arabicSize}>{p.text}</Arabic>
          </View>
        ))
        : d.ar ? <Arabic font={d.uthmani ? quran : undefined} center={center} size={arabicSize}>{d.ar}</Arabic> : null}
      {showTransliteration && sound ? <Txt center={center} color={c.soft}>{sound}</Txt> : null}
      {meaning && (showMeaning || !d.ar) ? <Txt center={center && !!d.ar} size={17}>{meaning}</Txt> : null}
      {d.after ? <Txt center={center && !!d.ar} kind="small">{t(d.after)}</Txt> : null}
    </View>
  );
}

/** The source, and what can be done with a dua. */
export function DuaActions({ d, center, children }: { d: Dua; center?: boolean; children?: React.ReactNode }) {
  const { c } = useTheme();
  const saved = useApp((s) => s.duas.favourites.includes(d.id));
  const [copied, setCopied] = useState(false);
  return (
    <View style={{ gap: 2 }}>
      {d.ref ? <Txt kind="small" center={center} color={c.primary} style={{ fontFamily: F.strong }}>{source(d.ref)}</Txt> : null}
      <View style={[styles.actions, center && { justifyContent: 'center', marginStart: 0 }]}>
        <IconBtn icon="bookmark-simple" filled={saved} color={saved ? c.primary : c.soft} label={saved ? t('Take out of saved') : t('Save this dua')} onPress={() => toggleSavedDua(d.id)} />
        <IconBtn icon={copied ? 'check' : 'copy'} color={copied ? c.primary : c.soft} label={t('Copy')} onPress={() => void copyText(duaText(d)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })} />
        <IconBtn icon="share-network" color={c.soft} label={t('Share')} onPress={() => void shareText(duaText(d))} />
        {children}
      </View>
    </View>
  );
}

/** One dua in a list of them, with a small counter when it is said more than once. */
export function DuaView({ d, first, name, children }: { d: Dua; first?: boolean; name?: string; children?: React.ReactNode }) {
  const { c } = useTheme();
  const [said, setSaid] = useState(0);
  const say = () => {
    const n = said >= d.n ? 1 : said + 1;
    if (n >= d.n) knock();
    else tick();
    setSaid(n);
  };
  return (
    <Card style={[styles.item, !first && { marginTop: 14 }]}>
      {name ? <Txt kind="heading" accessibilityRole="header">{name}</Txt> : null}
      <DuaText d={d} center={false} />
      {d.ar || d.title ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
          <View style={{ flex: 1 }}><DuaActions d={d}>{children}</DuaActions></View>
          {d.n > 1 && <CountArch ground={c.raised} n={d.n} said={said} width={54} onPress={say} />}
        </View>
      ) : (
        <Txt kind="small" color={c.primary} style={{ fontFamily: F.strong }}>{source(d.ref)}</Txt>
      )}
    </Card>
  );
}

/** The button that counts: a doorway that fills from the floor, a little more each time. */
export function CountArch({ n, said, width, onPress, ground }: { n: number; said: number; width: number; onPress: () => void; /** What it stands on, when that is not the page. */ ground?: string }) {
  const { c, fs } = useTheme();
  const still = useReducedMotion();
  const height = Math.round(width * 1.18);
  const share = Math.min(1, said / n);
  const level = useSharedValue(share);
  useEffect(() => {
    level.set(still ? share : withTiming(share, { duration: 200 }));
  }, [share, still, level]);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - level.get()) * height }] }));
  const full = said >= n;
  const ink = full ? c.onPrimary : c.onTint;
  const shape = archPath(width - 3, height - 3, 1.5, 1.5, width * 0.09);
  const big = width > 70;
  return (
    <Press
      quiet
      onPress={onPress}
      accessibilityLabel={n === 1 ? (full ? t('Said') : t('Tap when you have said it')) : t('Count. {n} of {all}', { n: said, all: n })}
      style={{ width, height, alignItems: 'center', justifyContent: 'center' }}
    >
      {/* The colors stop just inside the box, so no edge of them shows around the arch. */}
      <View style={[styles.level, { backgroundColor: c.tint }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: full ? c.primary : c.dark ? c.tone('#0B6B50') : c.tone('#A7C4AE') }, fill]} />
      </View>
      {/* What lies outside the arch is painted over in the color of what it stands on. */}
      <View style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height} aria-hidden>
          <Path d={`M-1 -1H${width + 1}V${height + 1}H-1Z${shape}`} fillRule="evenodd" fill={ground ?? c.bg} />
          <Path d={shape} fill="none" stroke={c.primary} strokeWidth={big ? 2 : 1.5} />
        </Svg>
      </View>
      <View style={{ alignItems: 'center', marginTop: height * 0.16 }}>
        {full || n === 1 ? (
          <Icon name="check" size={big ? 34 : 22} color={ink} />
        ) : (
          <>
            <Txt kind="number" size={big ? (n > 99 ? 26 : 32) : 19} color={ink} style={{ lineHeight: fs(big ? 34 : 24) }}>{said || n}</Txt>
            {big && <Txt kind="tiny" color={ink}>{said ? t('of {n}', { n }) : t('times')}</Txt>}
          </>
        )}
      </View>
    </Press>
  );
}

/** Text size and which lines are shown, for all duas. */
export function DuaLook({ steps }: { steps?: boolean }) {
  const d = useApp((s) => s.duas);
  const line = (k: 'showTransliteration' | 'showMeaning' | 'goOn', title: string, hint?: string) => (
    <Row title={title} hint={hint} right={<Toggle label={title} on={d[k]} onChange={(on) => patch('duas', { [k]: on })} />} />
  );
  return (
    <>
      <Arabic center size={d.arabicSize}>{'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ'}</Arabic>
      <Row first title={t('Size of the Arabic')} right={<Stepper label={t('Size of the Arabic')} value={d.arabicSize} min={20} max={48} step={2} onChange={(arabicSize) => patch('duas', { arabicSize })} />} />
      {!rtl() && line('showTransliteration', t('Arabic in Latin letters'), t('A help for beginners. It cannot show every sound'))}
      {!rtl() && line('showMeaning', t('Meaning'))}
      {steps && line('goOn', t('Go on by itself'), t('The next dua comes once you have counted one'))}
    </>
  );
}

/** For writing a dua of one's own. */
export function DuaForm({ m, set, onDone }: { m?: MyDua; set?: SetId; onDone: (id: string | null) => void }) {
  const mine = useApp((s) => s.duas.mine);
  const [{ title, text, ar, n, sets }, change, forget] = useDraft<Required<Omit<MyDua, 'id'>>>(m ? null : `dua-${set ?? 'new'}`, { title: '', text: '', ar: '', n: 1, sets: set ? [set] : [], ...m });
  const save = () => {
    const next: MyDua = { id: m?.id ?? `own-${Date.now()}`, title: title.trim() || t('My dua'), ar: ar.trim(), text: text.trim(), n, sets };
    patch('duas', { mine: m ? mine.map((x) => (x.id === m.id ? next : x)) : [...mine, next] });
    forget();
    onDone(next.id);
  };
  const remove = () => {
    patch('duas', { mine: mine.filter((x) => x.id !== m?.id), favourites: get().duas.favourites.filter((x) => x !== m?.id) });
    onDone(null);
  };
  return (
    <View style={{ gap: 14 }}>
      <Field label={t('Name')} value={title} onChangeText={(x) => change({ title: x })} placeholder={t('For example: For my parents')} />
      <Field label={t('Your words, or the meaning')} value={text} onChangeText={(x) => change({ text: x })} multiline style={{ minHeight: 96, textAlignVertical: 'top' }} />
      <Field label={t('Arabic, if you like')} value={ar} onChangeText={(x) => change({ ar: x })} multiline style={{ textAlign: 'right', fontSize: 20 }} />
      <View style={{ gap: 8 }}>
        <Txt kind="small">{t('Say it together with')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SETS.map((s) => <Chip key={s} label={t(SET_NAMES[s].short)} on={sets.includes(s)} onPress={() => change({ sets: flip(sets, s) })} />)}
        </View>
      </View>
      <Row first title={t('How many times')} right={<Stepper label={t('How many times')} value={n} min={1} max={1000} onChange={(x) => change({ n: x })} />} />
      <Btn title={t('Save')} disabled={!text.trim() && !ar.trim()} onPress={save} />
      {m && <Btn title={t('Delete this dua')} kind="danger" icon="trash" onPress={remove} />}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { paddingTop: 20, paddingBottom: 12, gap: 14 },
  actions: { flexDirection: 'row', alignItems: 'center', marginStart: -10 },
  level: { position: 'absolute', left: 1, right: 1, top: 1, bottom: 1, overflow: 'hidden' },
});

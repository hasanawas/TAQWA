// The pieces the pages of the guide are made of.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { source, t } from '../i18n';
import type { Guide, Line, Part, Step } from '../lib/guide.ts';
import { findNearby } from '../native/maps';
import { roundsNow, SEVEN, type Rounds } from '../lib/rounds.ts';
import { nowMs } from '../state/clock';
import { wordsOf } from '../state/guide';
import { patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { DuaText, isShort } from './dua';
import { Figure } from './Figure';
import { Icon } from './Icon';
import { Box, Btn, Card, Divider, Press, Row, Section, Sheet, Txt } from './ui';

/** Opens a page of the app. "maps:mosque" asks the phone's maps app for mosques nearby. */
export const open = (path: string) => (path.startsWith('maps:') ? void findNearby(path.slice(5)) : router.push(path as '/'));

/** Where something comes from. */
export function Source({ children, center }: { children?: string; center?: boolean }) {
  const { c } = useTheme();
  return children ? <Txt kind="small" center={center} color={c.primary} style={{ fontFamily: F.medium }}>{source(children)}</Txt> : null;
}

/** The words of a step: Arabic, its sound and its meaning. */
export function Say({ ids, side }: { ids?: string[]; /** Everything from the side, not in the middle. */ side?: boolean }) {
  const { c } = useTheme();
  const list = wordsOf(ids);
  if (!list.length) return null;
  return (
    <View style={[styles.say, { backgroundColor: c.sunken }]}>
      {list.map((d, i) => (
        <View key={d.id} style={[{ gap: 8 }, i > 0 && [styles.next, { borderTopColor: c.line }]]}>
          <DuaText d={d} center={!side && isShort(d)} />
          <Source center={!side && isShort(d)}>{d.ref}</Source>
        </View>
      ))}
    </View>
  );
}

/** Shows the pictures with a woman instead of a man, or the other way round. */
export function PersonSwitch() {
  const { c } = useTheme();
  const woman = useApp((s) => s.look.person === 'woman');
  return (
    <Press onPress={() => patch('look', { person: woman ? 'man' : 'woman' })} hitSlop={10} style={styles.person}>
      <Txt kind="small" color={c.primary} style={{ fontFamily: F.strong }}>{woman ? t('Show a man') : t('Show a woman')}</Txt>
    </Press>
  );
}

/** Opens the page that counts the seven rounds. */
export function CountRounds({ of }: { of: Rounds }) {
  const n = useApp((s) => roundsNow(s.rounds[of], nowMs()).length);
  const title = n && n < SEVEN ? t('Go on counting, {n} of {all}', { n, all: SEVEN }) : t('Count the seven rounds');
  return <Btn kind="soft" icon={of === 'tawaf' ? 'arrow-counter-clockwise' : 'repeat'} title={title} onPress={() => open(`/guide/rounds?of=${of}`)} />;
}

function StepCard({ step, n }: { step: Step; n: number }) {
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <Figure picture={step.picture} width={104} n={n} />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt kind="heading" accessibilityRole="header">{t(step.title)}</Txt>
          <Txt>{t(step.text)}</Txt>
          <Source>{step.src}</Source>
        </View>
      </View>
      <Say ids={step.say} side />
      {step.rounds && <CountRounds of={step.rounds} />}
    </Card>
  );
}

function Fact({ line, n, first }: { line: Line; n?: number; first?: boolean }) {
  const { c } = useTheme();
  const body = (
    <>
      {n ? <View style={[styles.n, { backgroundColor: c.tint }]}><Txt kind="small" color={c.onTint} style={{ fontFamily: F.strong }}>{n}</Txt></View> : null}
      <View style={{ flex: 1, gap: 3 }}>
        <Txt style={{ fontFamily: F.strong }}>{t(line.title)}</Txt>
        {line.text ? <Txt color={c.soft}>{t(line.text)}</Txt> : null}
        <Source>{line.src}</Source>
      </View>
      {line.go ? <Icon name="caret-right" size={16} color={c.faint} /> : null}
    </>
  );
  return (
    <View>
      {!first && <Divider start={n ? 58 : 16} />}
      {line.go ? <Press feel="row" onPress={() => open(line.go!)} style={styles.fact}>{body}</Press> : <View style={styles.fact}>{body}</View>}
      {line.say ? <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}><Say ids={line.say} side /></View> : null}
    </View>
  );
}

/** `from` is the number of steps in the parts before this one, so that a whole prayer is counted through. */
export function PartView({ part, from = 0, people }: { part: Part; from?: number; people?: boolean }) {
  return (
    <Section title={t(part.title)} action={people && part.steps ? <PersonSwitch /> : undefined}>
      {part.intro ? <Txt style={{ marginBottom: 6 }}>{t(part.intro)}</Txt> : null}
      <Source>{part.src}</Source>
      <View style={{ gap: 14, marginTop: part.intro || part.src ? 10 : 0 }}>
        {part.steps?.map((s, i) => <StepCard key={i} step={s} n={from + i + 1} />)}
        {part.lines && <Box>{part.lines.map((l, i) => <Fact key={l.title} line={l} first={i === 0} n={part.counted ? i + 1 : undefined} />)}</Box>}
      </View>
    </Section>
  );
}

/** Where the schools of law differ, for those who want to know. */
export function Differ({ lines }: { lines: string[] }) {
  const { c } = useTheme();
  const [on, setOn] = useState(false);
  return (
    <Section box>
      <Row first icon="info" title={t('Where scholars differ')} hint={t('If you learned it another way, look here')} onPress={() => setOn(true)} />
      <Sheet open={on} onClose={() => setOn(false)} title={t('Where scholars differ')}>
        <Txt kind="small" style={{ marginBottom: 6 }}>{t('The four schools of law (Hanafi, Maliki, Shafi\'i and Hanbali) agree on most things. These are the main points on which they do not.')}</Txt>
        {lines.map((x, i) => <Txt key={x} style={[styles.differ, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>{t(x)}</Txt>)}
      </Sheet>
    </Section>
  );
}

export function SeeAlso({ see }: { see: NonNullable<Guide['see']> }) {
  return <Section box title={t('See also')}>{see.map((x, i) => <Row key={x.go} first={i === 0} title={t(x.title)} onPress={() => open(x.go)} />)}</Section>;
}

const styles = StyleSheet.create({
  say: { borderRadius: 16, padding: 16, gap: 16 },
  next: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14 },
  person: { minHeight: 32, justifyContent: 'center' },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, minHeight: 56 },
  n: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  differ: { paddingVertical: 12 },
});

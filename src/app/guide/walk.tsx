import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DayWindow } from '../../components/Arch';
import { DuaLook } from '../../components/dua';
import { Figure } from '../../components/Figure';
import { CountRounds, PersonSwitch, Say, Source } from '../../components/guide';
import { StatusInk } from '../../components/StatusInk';
import { Move, Turning, useArrowKeys } from '../../components/turning';
import { Btn, goBack, IconBtn, Note, Page, Progress, Row, Section, Sheet, Txt } from '../../components/ui';
import { RakahWindows } from '../../components/Rakahs';
import { count, t } from '../../i18n';
import { POSES } from '../../lib/figures.ts';
import { ALOUD, FARD, guideById, movesOf, stepsOfGuide, type Move as OneMove, type Step } from '../../lib/guide.ts';
import { PRAYERS, type Prayer } from '../../lib/prayer.ts';
import { useAwake } from '../../native/awake';
import { useSize } from '../../native/size';
import { useNames } from '../../state/clock';
import { keepStep, stepOf } from '../../state/guide';
import { get } from '../../state/store';
import { F, useTheme } from '../../theme';

type Chosen = { title: string; rakahs: number; aloud: boolean };

/** Something from the guide, one step at a time on the whole screen. A prayer is chosen first. */
export default function Walk() {
  const { what, at } = useLocalSearchParams<{ what?: string; at?: string }>();
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const g = guideById(what ?? '');
  if (g?.walk && g.id !== 'prayer') return <Steps key={`${g.id} ${at}`} id={g.id} at={at === undefined ? undefined : Number(at) || 0} title={t(g.title)} steps={stepsOfGuide(g)} />;
  if (!chosen) return <Choose onChoose={setChosen} />;
  return <Steps key={chosen.title} title={chosen.title} steps={movesOf(chosen.rakahs, chosen.aloud)} rakahs={chosen.rakahs} onOther={() => setChosen(null)} />;
}

function Choose({ onChoose }: { onChoose: (c: Chosen) => void }) {
  const names = useNames();
  const pick = (p: Prayer) => onChoose({ title: names[p], rakahs: FARD[p], aloud: ALOUD.includes(p) });
  return (
    <Page title={t('Practise a prayer')}>
      <Txt style={{ marginTop: 2 }}>{t('Follow each position with its picture and its words. Take all the time you need.')}</Txt>
      <Section box title={t('Which prayer?')}>
        {PRAYERS.map((p, i) => <Row key={p} first={i === 0} title={names[p]} hint={`${count(FARD[p], "1 rak'ah", "{n} rak'ahs")}, ${!ALOUD.includes(p) ? t('quietly') : FARD[p] === 2 ? t('aloud') : t('the first two aloud')}`} onPress={() => pick(p)} right={<RakahWindows n={FARD[p]} />} />)}
        <Row title={t('A Sunnah prayer')} hint={t("2 rak'ahs, quietly. The shortest one to begin with")} onPress={() => onChoose({ title: t('A Sunnah prayer'), rakahs: 2, aloud: false })} right={<RakahWindows n={2} kind="sunnah" />} />
      </Section>
      <Note>{t('This is for learning. When you really pray, put the phone away and leave out what you do not know yet.')}</Note>
    </Page>
  );
}

const isMove = (s: Step): s is OneMove => 'rakah' in s;

function Steps({ id = '', at, title, steps, rakahs, onOther }: { id?: string; /** The step to begin with. */ at?: number; title: string; steps: Step[]; rakahs?: number; onOther?: () => void }) {
  useAwake();
  const { c, fs } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useSize();
  const [i, setI] = useState(() => Math.min(steps.length - 1, Math.max(0, at ?? stepOf(get(), id))));
  const [look, setLook] = useState(false);
  const s = steps[i] as Step | undefined;
  // An Umrah takes hours. Whoever opens the app again goes on where they were.
  useEffect(() => keepStep(id, i === steps.length ? 0 : i), [id, i, steps.length]);
  const go = useCallback((by: number) => setI((x) => Math.min(steps.length, Math.max(0, x + by))), [steps.length]);
  useArrowKeys(go);
  const people = steps.some((x) => x.picture in POSES && x.picture !== 'asking');
  // Beside a short title in the bar, or below the picture where large text needs the room.
  const inBar = width >= fs(330);
  const back = () => (i === 0 || !s ? goBack() : go(-1));
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusInk />
      <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
        <IconBtn icon="x" label={t('Close')} onPress={goBack} />
        <View style={{ flex: 1 }}>
          <Txt kind="strong" numberOfLines={1} accessibilityRole="header" size={18} most={1.3} style={{ fontFamily: F.title }}>{title}</Txt>
          <Txt kind="tiny">{!s ? t('Finished') : isMove(s) ? t("Rak'ah {n} of {all}", { n: s.rakah, all: rakahs ?? 2 }) : t('Step {n} of {all}', { n: i + 1, all: steps.length })}</Txt>
        </View>
        {people && s && inBar && <View style={{ paddingHorizontal: 10 }}><PersonSwitch /></View>}
        <IconBtn icon="text-aa" label={t('Text size and lines')} onPress={() => setLook(true)} />
      </View>
      <View style={{ paddingHorizontal: 20 }}><Progress value={i / steps.length} height={4} /></View>

      {s ? (
        <>
          <Turning id={String(i)} at={i} onTurn={go}>
            <View style={{ alignItems: 'center' }}>
              <Figure picture={s.picture} width={height < 700 ? 150 : 190} />
              {people && !inBar && s.picture in POSES && <PersonSwitch />}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
                <Txt kind="title" size={25} center accessibilityRole="header">{t(s.title)}</Txt>
                {isMove(s) && s.voice && <View style={[styles.voice, { backgroundColor: c.tint }]}><Txt kind="tiny" color={c.onTint}>{s.voice === 'aloud' ? t('Aloud') : t('Quietly')}</Txt></View>}
              </View>
              <Txt center style={{ marginTop: 6, maxWidth: 420 }}>{t(s.text)}</Txt>
            </View>
            {s.say && <View style={{ marginTop: 18 }}><Say ids={s.say} /></View>}
            {s.rounds && <View style={{ marginTop: 18 }}><CountRounds of={s.rounds} /></View>}
            <View style={{ marginTop: 14 }}><Source center>{s.src}</Source></View>
          </Turning>
          <View style={[styles.foot, { borderTopColor: c.line, paddingBottom: insets.bottom + 12 }]}>
            <Move icon="arrow-left" label={t('The step before')} off={i === 0} onPress={back} />
            {rakahs && isMove(s) ? (
              <View style={[styles.rakahs, { backgroundColor: c.dark ? c.wallRaised : c.wall }]} accessible accessibilityLabel={t("Rak'ah {n} of {all}", { n: s.rakah, all: rakahs })}>
                {Array.from({ length: rakahs }, (_, r) => <DayWindow key={r} share={shareOf(steps, i, r + 1)} today={s.rakah === r + 1} size={30} />)}
              </View>
            ) : (
              <Txt kind="small">{t('{n} of {all}', { n: i + 1, all: steps.length })}</Txt>
            )}
            <Move icon="arrow-right" main label={t('Next step')} onPress={() => go(1)} />
          </View>
        </>
      ) : (
        <ScrollView contentContainerStyle={[styles.end, { paddingBottom: insets.bottom + 24 }]}>
          <Figure picture="asking" width={160} />
          <Txt kind="title" center style={{ marginTop: 22 }}>{t('You have finished')}</Txt>
          <Txt center color={c.soft} style={{ marginTop: 6, maxWidth: 300 }}>{t('May Allah accept it from you and make it easy.')}</Txt>
          <View style={{ alignSelf: 'stretch', marginTop: 30, gap: 10 }}>
            <Btn title={t('Close')} onPress={goBack} />
            <Btn kind="soft" title={t('Once more')} onPress={() => setI(0)} />
            {onOther && <Btn kind="plain" title={t('Another prayer')} onPress={onOther} />}
          </View>
        </ScrollView>
      )}
      <Sheet open={look} onClose={() => setLook(false)} title={t('Text')}><DuaLook /></Sheet>
    </View>
  );
}

/** How much of a rak'ah has been done, from 0 to 1. Its window fills with it. */
function shareOf(steps: Step[], i: number, rakah: number): number {
  const mine = steps.map((s, n) => ({ s, n })).filter(({ s }) => isMove(s) && s.rakah === rakah);
  return mine.filter(({ n }) => n < i).length / mine.length;
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 8, gap: 2 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 28, paddingTop: 12 },
  voice: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  rakahs: { flexDirection: 'row', gap: 9, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 6 },
  end: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingTop: 24 },
});

import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { AyahWords } from '../../components/memorise';
import { Listening } from '../../components/recital';
import { Btn, goBack, IconBtn, Page, Progress, Sheet, Txt, useLeave } from '../../components/ui';
import { count, t } from '../../i18n';
import { hiddenWords, partsOfAyah, stagesOf, wordList, type Stage } from '../../lib/memorise.ts';
import type { Ayah } from '../../lib/quran.ts';
import { useAwake } from '../../native/awake';
import { knock } from '../../native/haptics';
import { side } from '../../native/side';
import { useToday } from '../../state/clock';
import { keepLesson, keyOf, learned, learnedOn, nextIn, review } from '../../state/memorise';
import { counts, LANGUAGES, refText, useText } from '../../state/quran';
import { getReady, pauseOrPlay, reciteBit, stopReciting, useRecital } from '../../state/recite';
import { get, useApp } from '../../state/store';
import { useTheme } from '../../theme';

const NONE: ReadonlySet<number> = new Set();

export default function LearnPage() {
  const params = useLocalSearchParams<{ s: string; a: string }>();
  const x = { s: Number(params.s), a: Number(params.a) };
  const ar = useText('ar', true);
  const { c } = useTheme();
  if (!(x.a >= 1 && x.a <= (counts[x.s - 1] ?? 0))) return <Redirect href="/memorise" />;
  if (!ar) return <Page title={refText(x)}><ActivityIndicator color={c.primary} style={{ marginTop: 80 }} /></Page>;
  return <Lesson key={keyOf(x)} x={x} text={ar[x.s - 1][x.a - 1]} before={x.a > 1 ? ar[x.s - 1][x.a - 2] : undefined} />;
}

/** What to do at a step, in a few words. */
function told(stage: Stage, whole: boolean): { title: string; text: string } {
  if (stage.before) return { title: t('Together with the ayah before'), text: t('Say both from memory, one after the other, without a break.') };
  if (stage.level === 0) return { title: t('Listen'), text: t('Hear it, and read along until it feels easy.') };
  if (stage.level === 3) return { title: t('From memory'), text: whole ? t('Say the whole ayah. Tap a line if you need its word.') : t('Say this part. Tap a line if you need its word.') };
  return { title: t('Some words are gone'), text: t('Read it aloud and fill them in. Tap a line if you need its word.') };
}

function Lesson({ x, text, before }: { x: Ayah; text: string; before?: string }) {
  useAwake();
  const { c } = useTheme();
  const { key } = useToday();
  const words = useMemo(() => wordList(text), [text]);
  const first = useMemo(() => (before ? wordList(before) : []), [before]);
  const parts = useMemo(() => partsOfAyah(words), [words]);
  const [known] = useState(() => !!get().memorise.ayahs[keyOf(x)]);
  const stages = useMemo(() => stagesOf(words, !!before && !!get().memorise.ayahs[`${x.s}:${x.a - 1}`]), [words, before, x.s, x.a]);
  const [at, setAt] = useState(() => {
    const { lesson } = get().memorise;
    return lesson && keyOf(lesson) === keyOf(x) ? Math.min(stages.length - 1, lesson.stage) : 0;
  });
  const [shown, setShown] = useState(NONE);
  const [shownBefore, setShownBefore] = useState(NONE);
  const [done, setDone] = useState(false);
  const [voice, setVoice] = useState(false);
  const hear = useApp((s) => s.memorise.hear);
  const daily = useApp((s) => s.memorise.daily);
  const today = useApp((s) => learnedOn(s.memorise, key));
  const q = useApp((s) => s.quran);
  const lang = LANGUAGES.find((l) => l.id === q.language) ?? LANGUAGES[0];
  const meaning = useText(lang.id);
  const recital = useRecital();
  const played = useRef(false);
  useEffect(() => getReady(), []);
  useLeave(() => { if (played.current) stopReciting(); });

  const stage = stages[at];
  const hidden = useMemo(() => hiddenWords(stage.span, stage.level), [stage]);
  const whole = stage.span[0] === 1 && stage.span[1] === words.length;
  const part = parts.findIndex(([from, to]) => from === stage.span[0] && to === stage.span[1]);
  const last = at === stages.length - 1;
  const go = (to: number) => {
    setAt(to);
    setShown(NONE);
    setShownBefore(NONE);
    if (played.current) stopReciting();
    if (!known) keepLesson(x, to);
  };
  const here = recital?.at.s === x.s && recital.at.a === x.a ? recital : null;
  const play = () => {
    if (here && played.current) return pauseOrPlay();
    played.current = true;
    reciteBit(x, stage.span, stage.level === 0 ? hear : 1);
  };
  const finish = (knew: boolean) => {
    if (!knew) return go(Math.max(0, stages.findLastIndex((s) => s.level === 1 || s.level === 0)));
    if (played.current) stopReciting();
    if (known) review(x, 'knew');
    else learned(x);
    knock();
    setDone(true);
  };
  const { title, text: about } = told(stage, whole);
  const next = nextIn(get().memorise, x.s);

  if (done) {
    return (
      <Page title={refText(x)} footer={
        <View style={{ gap: 4 }}>
          {next && !known && <Btn title={t('Learn ayah {a}', { a: next.a })} kind={today >= daily ? 'soft' : 'main'} onPress={() => router.replace(`/memorise/learn?s=${next.s}&a=${next.a}`)} />}
          <Btn title={t('Done')} kind={next && !known && today < daily ? 'plain' : 'main'} onPress={goBack} />
        </View>
      }>
        <View style={{ marginTop: 20, gap: 10 }}>
          <Txt kind="title">{known ? t('Well done') : next ? t('You know it') : t('You know the whole surah')}</Txt>
          <Txt>{known ? t('Going over it again keeps it firm.') : t('You will be asked for it tomorrow, and then after longer and longer times.')}</Txt>
          {!known && next && today >= daily && <Txt kind="small">{count(today, 'This was your ayah for today. What is learned slowly stays longer.', 'You learned {n} ayahs today. What is learned slowly stays longer.')}</Txt>}
          <View style={{ marginTop: 16 }}><AyahWords x={x} words={words} span={[1, words.length]} hidden={new Set()} shown={new Set()} onShow={() => {}} /></View>
        </View>
      </Page>
    );
  }
  return (
    <Page
      title={refText(x)}
      right={<IconBtn icon="sliders-horizontal" label={t('How it is recited')} onPress={() => setVoice(true)} />}
      footer={
        <View style={{ gap: 8 }}>
          {last ? (
            <>
              <Btn title={t('I said it without looking')} icon="check" onPress={() => finish(true)} />
              <Btn title={t('Not yet, practise once more')} kind="soft" onPress={() => finish(false)} />
            </>
          ) : (
            <Btn title={stage.level ? t('Go on') : stages[at + 1].level < 3 ? t('Now hide some words') : t('Now hide the words')} onPress={() => go(at + 1)} />
          )}
        </View>
      }
    >
      <Progress value={(at + 1) / (stages.length + 1)} />
      <View style={{ marginTop: 18, gap: 3 }}>
        {parts.length > 1 && !stage.before && <Txt kind="small" color={c.primary}>{whole ? t('The whole ayah') : t('Part {n} of {all}', { n: part + 1, all: parts.length })}</Txt>}
        <Txt kind="heading">{title}</Txt>
        <Txt kind="small">{about}</Txt>
      </View>
      <View style={{ marginTop: 18, gap: 10 }}>
        {stage.before && <AyahWords x={{ s: x.s, a: x.a - 1 }} words={first} span={[1, first.length]} hidden={hiddenWords([1, first.length], 3)} shown={shownBefore as Set<number>} onShow={(n) => setShownBefore(new Set([...shownBefore, n]))} soft />}
        <AyahWords x={x} words={words} span={stage.span} hidden={hidden} shown={shown as Set<number>} onShow={(n) => setShown(new Set([...shown, n]))} />
      </View>
      <Btn
        title={recital?.failed ? t('It could not be loaded. Check your internet') : here?.playing ? t('Pause') : here ? t('Play') : stage.level === 0 && hear > 1 ? t('Hear it {n} times', { n: hear }) : t('Hear it')}
        kind="soft" icon={here?.playing ? 'pause' : 'play'} onPress={play} style={{ marginTop: 20 }}
      />
      {stage.level > 0 && <Btn title={shown.size >= hidden.size ? t('Hide them again') : t('Show all words')} kind="plain" onPress={() => { const all = shown.size >= hidden.size; setShown(all ? NONE : hidden); setShownBefore(all || !stage.before ? NONE : hiddenWords([1, first.length], 3)); }} />}
      {stage.level === 0 && at === 0 && meaning && <Txt color={c.soft} style={[{ marginTop: 18 }, lang.rtl ? { writingDirection: 'rtl', textAlign: side('right') } : undefined]}>{meaning[x.s - 1][x.a - 1]}</Txt>}
      <Sheet open={voice} onClose={() => setVoice(false)} title={t('How it is recited')}><Listening /></Sheet>
    </Page>
  );
}

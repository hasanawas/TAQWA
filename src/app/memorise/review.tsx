import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { AyahWords } from '../../components/memorise';
import { Arabic, Btn, goBack, IconBtn, Page, Progress, Txt, useLeave } from '../../components/ui';
import { count, t } from '../../i18n';
import { hiddenWords, wordList, type Grade } from '../../lib/memorise.ts';
import type { Ayah } from '../../lib/quran.ts';
import { useAwake } from '../../native/awake';
import { knock } from '../../native/haptics';
import { useToday } from '../../state/clock';
import { dueAyahs, keyOf, review } from '../../state/memorise';
import { refText, surahName, useText } from '../../state/quran';
import { reciteBit, stopReciting, useRecital } from '../../state/recite';
import { get, useApp } from '../../state/store';
import { useTheme } from '../../theme';

/** No more than this at one time. The rest waits until the person goes on. */
const ONCE = 20;
type Turn = { x: Ayah; again?: boolean };

export default function ReviewPage() {
  const { c } = useTheme();
  const { key } = useToday();
  const ar = useText('ar', true);
  const begin = (): Turn[] => dueAyahs(get().memorise, key).slice(0, ONCE).map((x) => ({ x }));
  const [turns, setTurns] = useState(begin);
  const [at, setAt] = useState(0);
  const left = useApp((s) => dueAyahs(s.memorise, key).length);
  const now = turns[at];
  if (!ar) return <Page title={t('Review')}><ActivityIndicator color={c.primary} style={{ marginTop: 80 }} /></Page>;
  if (!now) {
    return (
      <Page title={t('Review')} footer={
        <View style={{ gap: 4 }}>
          {left > 0 && <Btn title={count(left, '1 more ayah', '{n} more ayahs')} onPress={() => { setTurns(begin()); setAt(0); }} />}
          <Btn title={t('Done')} kind={left ? 'plain' : 'main'} onPress={goBack} />
        </View>
      }>
        <View style={{ marginTop: 20, gap: 10 }}>
          <Txt kind="title">{left ? t('Take a breath') : t('All reviewed for today')}</Txt>
          <Txt>{t('May Allah keep the Quran in your heart.')}</Txt>
        </View>
      </Page>
    );
  }
  const grade = (how: Grade) => {
    if (!now.again) review(now.x, how);
    // What was forgotten is asked once more at the end.
    if (how === 'forgot') setTurns([...turns, { x: now.x, again: true }]);
    else knock();
    setAt(at + 1);
  };
  const { s, a } = now.x;
  return <One key={`${at}:${keyOf(now.x)}`} x={now.x} text={ar[s - 1][a - 1]} before={a > 1 ? ar[s - 1][a - 2] : undefined} share={at / turns.length} onGrade={grade} />;
}

function One({ x, text, before, share, onGrade }: { x: Ayah; text: string; before?: string; share: number; onGrade: (how: Grade) => void }) {
  useAwake();
  const { c } = useTheme();
  const font = useApp((s) => (s.quran.font === 'amiri' ? ('quran' as const) : ('quranAlt' as const)));
  const words = useMemo(() => wordList(text), [text]);
  const hidden = useMemo(() => hiddenWords([1, words.length], 3), [words]);
  const [shown, setShown] = useState(() => new Set<number>());
  const recital = useRecital();
  const played = useRef(false);
  useLeave(() => { if (played.current) stopReciting(); });
  const open = shown.size >= hidden.size;
  const nextWord = words.find(({ n }) => !shown.has(n))?.n;
  // The last words of the ayah before tell where to go on, as a teacher would say them.
  const cue = before ? wordList(before).slice(-6).map((w) => w.text).join(' ') : null;
  return (
    <Page
      title={refText(x)}
      right={<IconBtn icon={recital?.playing ? 'pause' : 'play'} label={recital?.playing ? t('Pause') : t('Hear it')} onPress={() => { if (recital?.playing) return stopReciting(); played.current = true; reciteBit(x, [1, words.length]); }} />}
      footer={open ? (
        <View style={{ gap: 8 }}>
          <Btn title={t('I knew it')} icon="check" onPress={() => onGrade('knew')} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Btn title={t('Nearly')} kind="soft" onPress={() => onGrade('nearly')} style={{ flexGrow: 1 }} />
            <Btn title={t('I forgot it')} kind="soft" onPress={() => onGrade('forgot')} style={{ flexGrow: 1 }} />
          </View>
        </View>
      ) : (
        <View style={{ gap: 4 }}>
          <Btn title={t('Show the ayah')} onPress={() => setShown(new Set(hidden))} />
          <Btn title={t('Show me the next word')} kind="plain" onPress={() => nextWord && setShown(new Set([...shown, nextWord]))} />
        </View>
      )}
    >
      <Progress value={share} />
      <Txt kind="small" style={{ marginTop: 18 }}>{open ? t('How did it go?') : cue ? t('Go on from memory after these words:') : t('Say from memory how {surah} begins.', { surah: surahName(x.s) })}</Txt>
      {cue && <Arabic font={font} size={22} color={c.soft} style={{ marginTop: 6 }}>{`… ${cue}`}</Arabic>}
      <View style={{ marginTop: 14 }}><AyahWords x={x} words={words} span={[1, words.length]} hidden={hidden} shown={shown} onShow={(n) => setShown(new Set([...shown, n]))} /></View>
    </Page>
  );
}

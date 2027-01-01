import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DayWindow } from '../components/Arch';
import { GoTo } from '../components/goto';
import { Wall } from '../components/Lattice';
import { Scene } from '../components/Scene';
import { Box, Btn, Page, Pick, Press, Row, Section, Sheet, Stepper, Toggle, Txt } from '../components/ui';
import { count, t } from '../i18n';
import { GOALS, juzShares, type Goal, type Plan } from '../lib/khatm.ts';
import { PAGES, type Ayah } from '../lib/quran.ts';
import { nameOf, repeatText, whenText } from '../lib/reminders.ts';
import { daysBetween, parseKey, shortDay } from '../lib/time.ts';
import { useSize } from '../native/size';
import { askToNotify } from '../native/sync';
import { use24, useNames, useToday } from '../state/clock';
import { beginPlan, goOnFrom, juzPages, juzStart, pageStart, planned, refText, surahName, useDaily } from '../state/quran';
import { editReminder, patch, useApp } from '../state/store';
import { useTheme } from '../theme';

const open = (x: Ayah) => router.push(`/reader?s=${x.s}&a=${x.a}`);
const LABELS: Record<Goal, () => string> = {
  ramadan: () => t('In Ramadan'), 30: () => t('Within {n} days', { n: 30 }), 60: () => t('Within {n} days', { n: 60 }), 180: () => t('Within half a year'), 365: () => t('Within a year'), own: () => t('At your own pace'),
};
/** The first page already brings a little light. */
const seen = (share: number) => (share ? Math.max(0.14, share) : 0);
/** What a plan asks of a day: "21 pages a day, about 4 after each prayer". */
function paceText(pages: number) {
  const each = Math.round(pages / 5);
  return [count(pages, '1 page a day', '{n} pages a day'), pages >= 5 ? count(each, 'about one after each prayer', 'about {n} after each prayer') : ''].filter(Boolean).join(', ');
}

/** The daily reading: a goal for the whole Quran, today's share, and thirty windows that fill as it is read. */
export default function Khatm() {
  const plan = useApp((s) => s.quran.plan);
  return plan ? <Going plan={plan} /> : <Choosing />;
}

function Choosing() {
  const { c } = useTheme();
  const today = useToday();
  const { goal: asked } = useLocalSearchParams<{ goal?: string }>();
  const [goal, setGoal] = useState<Goal>(asked === 'ramadan' ? 'ramadan' : '30');
  const [pages, setPages] = useState(2);
  const [from, setFrom] = useState(1);
  const [where, setWhere] = useState(false);
  return (
    <Page title={t('Daily reading')} footer={<Btn title={t('Begin')} onPress={() => beginPlan(planned(goal, today, { pages, from }))} />}>
      <Wall height={170} style={styles.card}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt kind="heading" size={23} color={c.onWall}>{t('Read the whole Quran')}</Txt>
          <Txt kind="small" color={c.onWallSoft}>{t('You see how much to read each day. If you miss a day, its pages are shared out over the others.')}</Txt>
        </View>
        <Scene scene="quran" width={76} edge />
      </Wall>
      <Section title={t('When do you want to finish?')}><Goals value={goal} onChange={setGoal} pages={pages} onPages={setPages} from={from} /></Section>
      <Section box>
        <Row first icon="book-open-text" title={from === 1 ? t('From the beginning') : t('From page {p}, {name}', { p: from, name: surahName(pageStart(from).s) })} hint={t('Tap to begin at another place')} onPress={() => setWhere(true)} />
      </Section>
      <Sheet open={where} onClose={() => setWhere(false)} title={t('Where do you begin?')}><GoTo s={pageStart(from).s} onGo={(_, page) => { setFrom(page); setWhere(false); }} /></Sheet>
    </Page>
  );
}

/** The goals, each with what it asks of a day. */
function Goals({ value, onChange, pages, onPages, from }: { value: Goal; onChange: (g: Goal) => void; pages: number; onPages: (n: number) => void; from: number }) {
  const today = useToday();
  const options = GOALS.map((id) => {
    const plan = planned(id, today, { pages, from });
    const when = id === 'ramadan' ? `${t('{from} to {to}', { from: shortDay(parseKey(plan.start)), to: shortDay(parseKey(plan.until!)) })}\u00a0· ` : '';
    return { id, label: LABELS[id](), hint: id === 'own' ? t('You choose how many pages a day') : when + paceText(plan.pages) };
  });
  return (
    <Box>
      <Pick options={options} value={value} onChange={onChange} />
      {value === 'own' && <Row title={t('Pages a day')} right={<Stepper label={t('Pages a day')} value={pages} min={1} max={60} onChange={onPages} />} />}
    </Box>
  );
}

function Going({ plan }: { plan: Plan }) {
  const { c } = useTheme();
  const today = useToday();
  const recent = useApp((s) => s.quran.recent);
  const daily = useDaily()!;
  const { begun, share, read, done, next, finish } = daily;
  const [panel, setPanel] = useState<'goal' | 'place' | 'end' | null>(null);
  const close = () => setPanel(null);
  const wait = daysBetween(today.day, parseKey(plan.start));
  const at = next ? (recent.find((r) => r.page === next) ?? pageStart(next)) : null;
  const enough = read >= share;
  const goal = plan.goal ?? 'own';
  const [title, line] = !at
    ? [t('You have read the whole Quran'), t('May Allah accept it from you and let you read it many times more.')]
    : !begun ? [wait === 1 ? t('It begins tomorrow') : t('It begins in {n} days', { n: wait }), paceText(share)]
    : enough ? [t("Today's reading is done"), t('Tomorrow you go on with page {p}.', { p: next! })]
    : [t('{done} of {all} pages today', { done: read, all: share }), t('From {ref}, page {p}', { ref: refText(at), p: next! })];
  return (
    <Page title={t('Daily reading')}>
      <Wall height={190} style={{ marginTop: 6 }}>
        <View style={styles.today}>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt kind="heading" size={23} color={c.onWall}>{title}</Txt>
            <Txt kind="small" color={c.onWallSoft}>{line}</Txt>
          </View>
          <DayWindow share={!at ? 1 : begun && share ? seen(Math.min(1, read / share)) : 0} today size={74} />
        </View>
        {at ? (
          begun && <Btn kind="gold" title={enough ? t('Read on') : t('Read now')} onPress={() => open(at)} style={{ marginTop: 16 }} />
        ) : (
          <Btn kind="gold" title={t('Begin again')} onPress={() => beginPlan(planned(goal, today, { pages: plan.pages, from: 1, anew: true }))} style={{ marginTop: 16 }} />
        )}
      </Wall>
      <Windows done={done} now={begun && next ? next : 0} />
      <Section box title={t('Your plan')}>
        <Row first icon="target" title={LABELS[goal]()} hint={`${paceText(share || plan.pages)}. ${at ? t('You finish on {date}.', { date: shortDay(parseKey(finish)) }) : ''}`.trim()} onPress={() => setPanel('goal')} />
        {begun && at && <Row icon="book-open-text" title={t('Reading from a printed mushaf?')} hint={t('Say where you are, and the pages are shared out again')} onPress={() => setPanel('place')} />}
        <Remind />
      </Section>
      <Btn kind="plain" title={t('Begin again or stop')} onPress={() => setPanel('end')} style={{ marginTop: 18 }} />
      <Sheet open={panel === 'goal'} onClose={close} title={t('When do you want to finish?')}><ChangeGoal plan={plan} onDone={close} /></Sheet>
      <Sheet open={panel === 'place'} onClose={close} title={t('Where are you now?')}>
        <Txt kind="small" style={{ marginBottom: 14 }}>{t('Choose the ayah, the juz or the page you read next. Everything before it counts as read.')}</Txt>
        <GoTo s={at?.s ?? 1} onGo={(x, page) => { goOnFrom(x ?? pageStart(page)); close(); }} />
        <Btn kind="plain" title={t('I have read it to the end')} onPress={() => { goOnFrom(null); close(); }} style={{ marginTop: 10 }} />
      </Sheet>
      <Sheet open={panel === 'end'} onClose={close} title={t('Begin again or stop')}>
        <Txt kind="small" style={{ marginBottom: 14 }}>{t('The windows are empty then. Your bookmark and the ayahs you saved stay.')}</Txt>
        <Btn kind="soft" title={t('Begin again from page 1')} onPress={() => { beginPlan(planned(goal, today, { pages: plan.pages, from: 1, anew: true })); close(); }} />
        <Btn kind="danger" title={t('Stop the daily reading')} onPress={() => { patch('quran', { plan: null }); close(); }} style={{ marginTop: 6 }} />
      </Sheet>
    </Page>
  );
}

function ChangeGoal({ plan, onDone }: { plan: Plan; onDone: () => void }) {
  const today = useToday();
  const [goal, setGoal] = useState<Goal>(plan.goal ?? 'own');
  const [pages, setPages] = useState(plan.pages);
  return (
    <>
      <Goals value={goal} onChange={setGoal} pages={pages} onPages={setPages} from={1} />
      <Btn title={t('Save')} onPress={() => { patch('quran', { plan: planned(goal, today, { pages, from: 1 }) }); onDone(); }} style={{ marginTop: 18 }} />
    </>
  );
}

/** Thirty windows, one for each juz. They fill from below as its pages are read. */
function Windows({ done, now }: { done: Set<number>; /** The page to read next. */ now: number }) {
  const { c } = useTheme();
  const wide = useSize().width > 560;
  const shares = juzShares(done, juzPages);
  const here = now ? juzPages.filter((p) => p <= now).length : 0;
  return (
    <Section title={t('Thirty windows')} hint={t('One for each juz. It fills with light as you read.')} foot={t('{done} of {all} pages read', { done: done.size, all: PAGES })}>
      <Box style={styles.windows}>
        {shares.map((share, i) => (
          <Press key={i} feel="push" onPress={() => open(juzStart(i + 1))} accessibilityLabel={`${t('Juz {n}', { n: i + 1 })}, ${share === 1 ? t('read') : t('{n} percent read', { n: Math.round(share * 100) })}`} style={[styles.window, wide && { width: '10%' }]}>
            <DayWindow light share={seen(share)} today={i + 1 === here} size={40} />
            <Txt kind="tiny" most={1.3} color={i + 1 === here ? c.primary : c.soft} style={{ lineHeight: undefined }}>{i + 1}</Txt>
          </Press>
        ))}
      </Box>
    </Section>
  );
}

/** The reminder to read, which is there from the beginning and off. */
function Remind() {
  const names = useNames();
  const h24 = use24();
  const r = useApp((s) => s.reminders).find((x) => x.id === 'quran');
  if (!r) return null;
  return (
    <Row
      icon="bell" title={t('Remind me')} hint={`${whenText(r.when, names, h24)} · ${repeatText(r.repeat, r.dayBefore)}`} onPress={() => router.push(`/reminder/${r.id}`)}
      right={<Toggle label={nameOf(r, names)} on={r.on} onChange={(on) => { editReminder(r.id, { on }); if (on) void askToNotify(); }} />}
    />
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  windows: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingVertical: 12 },
  window: { width: '16.66%', alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 64 },
});

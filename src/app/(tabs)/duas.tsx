import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { DuaForm } from '../../components/dua';
import { Feelings } from '../../components/feeling';
import { Icon } from '../../components/Icon';
import { Lattice } from '../../components/Lattice';
import { SetWindow } from '../../components/SetWindow';
import { Btn, Chip, IconBtn, Page, Press, Row, Search, Section, Sheet, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import { bare } from '../../lib/quran.ts';
import { END, findDuas, minutesFor, SETS, setFor, type Found, type SetId } from '../../lib/duas.ts';
import { useSize } from '../../native/size';
import { useNames, useNow } from '../../state/clock';
import { ADHKAR, asDua, CATEGORIES, homeOf, meaningOf, nameOfDua, saidIn, SET_NAMES, topicById, TOPICS, useSet } from '../../state/duas';
import { flip, patch, useApp } from '../../state/store';
import { F, useTheme } from '../../theme';

const COUNTED = TOPICS.reduce((n, x) => n + x.items.length, 0) + ADHKAR.length;

export default function Duas() {
  const now = useNow();
  const duas = useApp((s) => s.duas);
  const [words, setWords] = useState('');
  const [panel, setPanel] = useState<'often' | 'form' | null>(null);
  const fits = now ? setFor(now) : 'morning';
  const found = useMemo(() => findDuas(words, TOPICS, [...duas.mine.map(asDua), ...ADHKAR], t).slice(0, 60), [words, duas.mine]);
  const search = <Search value={words} onChange={setWords} placeholder={t('Search: travel, rain, worry')} />;
  const add = <IconBtn icon="plus" label={t('Add your own dua')} onPress={() => setPanel('form')} style={{ marginEnd: -10 }} />;
  const form = <Sheet open={panel === 'form'} onClose={() => setPanel(null)} title={t('Add your own dua')}><DuaForm onDone={() => { setPanel(null); router.push('/topics/mine'); }} /></Sheet>;

  if (words.trim()) {
    return (
      <>
        <Page root title={t('Duas')} right={add} list={
          <FlatList
            data={found}
            keyExtractor={(x) => `${x.topic?.id ?? ''}-${x.d?.id ?? ''}`}
            renderItem={({ item, index }) => <Result x={item} first={index === 0} />}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
            ListHeaderComponent={<View style={{ paddingBottom: 10 }}>{search}</View>}
            ListEmptyComponent={<Txt kind="small" style={{ paddingVertical: 20 }}>{t('Nothing found. Try another word, in English, in Arabic or as it sounds.')}</Txt>}
          />
        } />
        {form}
      </>
    );
  }
  return (
    <Page root title={t('Duas')} right={add}>
      {search}
      <Today set={fits} />
      <View style={styles.sets}>
        {SETS.filter((x) => x !== fits).map((x) => <Small key={x} set={x} />)}
      </View>

      <Section title={t('How do you feel?')}><Feelings few={6} /></Section>

      <Section title={t('Often needed')} action={<Btn title={t('Choose')} kind="plain" onPress={() => setPanel('often')} style={styles.change} />}>
        <View style={styles.chips}>
          {duas.often.map((id) => topicById(id)).map((x) => x && <Chip key={x.id} label={t(x.title)} onPress={() => router.push(`/dua/${x.id}`)} />)}
        </View>
      </Section>

      {(duas.favourites.length > 0 || duas.mine.length > 0) && (
        <Section title={t('Yours')}>
          {duas.favourites.length > 0 && <Row first icon="bookmark-simple" title={t('Saved duas')} value={String(duas.favourites.length)} onPress={() => router.push('/topics/saved')} />}
          {duas.mine.length > 0 && <Row first={!duas.favourites.length} icon="note-pencil" title={t('Written by you')} value={String(duas.mine.length)} onPress={() => router.push('/topics/mine')} />}
        </Section>
      )}

      <Section title={t('Every occasion')}>
        {CATEGORIES.map((x, i) => (
          <Row key={x.id} first={i === 0} icon={x.icon} title={t(x.title)} value={String(x.topics.length)} onPress={() => router.push(`/topics/${x.id}`)} />
        ))}
      </Section>
      <Txt kind="small" style={{ marginTop: 18 }}>{t('{n} duas from the Quran and the hadith, most of them as collected in Hisn al-Muslim. Each one shows where it is from.', { n: COUNTED })}</Txt>

      <Sheet open={panel === 'often'} onClose={() => setPanel(null)} title={t('Often needed')}>
        <Txt kind="small">{t('Choose what you want at the top of the page.')}</Txt>
        {CATEGORIES.map((x) => (
          <View key={x.id} style={{ marginTop: 18, gap: 8 }}>
            <Txt kind="strong">{t(x.title)}</Txt>
            <View style={styles.chips}>
              {x.topics.map((y) => <Chip key={y.id} label={t(y.title)} on={duas.often.includes(y.id)} onPress={() => patch('duas', { often: flip(duas.often, y.id) })} />)}
            </View>
          </View>
        ))}
      </Sheet>
      {form}
    </Page>
  );
}

const sizeOf = (n: number, minutes: number) => `${count(n, '1 dua', '{n} duas')} · ${t('{n} min', { n: minutes })}`;

/** The set that fits this hour. */
function Today({ set }: { set: SetId }) {
  const { c } = useTheme();
  const { width } = useSize();
  const names = useNames();
  const { round, prayer, steps } = useSet(set);
  const said = useApp((s) => saidIn(s, set, round));
  const done = said?.at === END;
  const at = steps.findIndex((d) => d.id === said?.at);
  const begun = !done && (at > 0 || (said?.counts[steps[0]?.id] ?? 0) > 0);
  return (
    <Press onPress={() => router.push(`/adhkar/${set}`)} style={[styles.today, { backgroundColor: c.wall }]}>
      <Lattice height={170} />
      <View style={{ flex: 1, gap: 4 }}>
        <Txt kind="heading" size={22} fit={width - 198} color={c.onWall}>{set === 'prayer' && prayer ? t('After {prayer}', { prayer: names[prayer] }) : t(SET_NAMES[set].title)}</Txt>
        <Txt kind="small" color={c.onWallSoft}>{done ? t('You have said these') : begun ? t('You are at {n} of {all}', { n: at + 1, all: steps.length }) : sizeOf(steps.length, minutesFor(steps))}</Txt>
        <View style={[styles.go, { backgroundColor: done ? c.wallRaised : c.gold }]}>
          <Txt kind="strong" color={done ? c.onWall : c.onGold}>{done ? t('Open') : begun ? t('Go on') : t('Begin')}</Txt>
        </View>
      </View>
      <SetWindow set={set} width={104} />
    </Press>
  );
}

function Small({ set }: { set: SetId }) {
  const { c } = useTheme();
  const { round, steps } = useSet(set);
  const done = useApp((s) => !!saidIn(s, set, round)?.done);
  return (
    <Press onPress={() => router.push(`/adhkar/${set}`)} style={styles.small}>
      <SetWindow set={set} width={72} />
      <Txt kind="strong" size={15} center fit={96} style={{ marginTop: 6 }}>{t(SET_NAMES[set].short)}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {done && <Icon name="check" size={13} color={c.primary} />}
        <Txt kind="tiny" center color={done ? c.primary : c.soft}>{done ? t('Said') : t('{n} min', { n: minutesFor(steps) })}</Txt>
      </View>
    </Press>
  );
}

function Result({ x: { topic, d }, first }: { x: Found; first: boolean }) {
  const { c } = useTheme();
  const open = () => {
    if (topic) router.push(d ? `/dua/${topic.id}?at=${d.id}` : `/dua/${topic.id}`);
    else if (d?.title) router.push('/topics/mine');
    else if (d) router.push(`/adhkar/${ADHKAR.find((a) => a.id === d.id)?.when === 'evening' ? 'evening' : 'morning'}?at=${d.id}`);
  };
  return (
    <Press onPress={open} style={[styles.result, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt numberOfLines={topic ? 2 : 1} style={{ fontFamily: F.medium }}>{topic ? t(topic.title) : nameOfDua(d!)}</Txt>
        {d ? <Txt kind="small" numberOfLines={2}>{topic ? (meaningOf(d) ?? (d.ar ? bare(d.ar) : t(d.before ?? ''))) : [homeOf(d), meaningOf(d)].filter(Boolean).join('. ')}</Txt> : <Txt kind="small">{count(topic!.items.length, '1 dua', '{n} duas')}</Txt>}
      </View>
      <Icon name="caret-right" size={16} color={c.faint} />
    </Press>
  );
}

const styles = StyleSheet.create({
  today: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 24, padding: 20, marginTop: 16, overflow: 'hidden' },
  go: { alignSelf: 'flex-start', minHeight: 44, borderRadius: 22, paddingHorizontal: 22, justifyContent: 'center', marginTop: 12 },
  sets: { flexDirection: 'row', marginTop: 16 },
  small: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  change: { minHeight: 44, paddingHorizontal: 8, marginEnd: -8 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 58 },
});

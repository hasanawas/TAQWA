import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Wall } from '../components/Lattice';
import { Scene } from '../components/Scene';
import { EveryDay } from '../components/EveryDay';
import { OpeningChoice } from '../components/Opening';
import { Arabic, Box, Btn, Card, Chip, Choice, Empty, IconBtn, Leaf, Note, Page, partOf, Row, Search, Section, Sheet, Txt } from '../components/ui';
import { rtl, t } from '../i18n';
import { fold } from '../lib/cities.ts';
import { isArabic, skeleton } from '../lib/quran.ts';
import { addDays, dayKey, type Day } from '../lib/time.ts';
import { copyText, shareText } from '../native/share';
import { column } from '../native/size';
import { useNow } from '../state/clock';
import { dealHadith, hadithAsText, hadithOn, HADITHS, hadithSource, hadithWords, type HadithItem } from '../state/daily';
import { flip, get, hijriAdjust, patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';

/** One hadith in full, with what can be done with it. */
export function HadithView({ h }: { h: HadithItem }) {
  const { c } = useTheme();
  const saved = useApp((s) => s.hadith.saved);
  const arabic = useApp((s) => s.hadith.arabic);
  const [copied, setCopied] = useState(false);
  const i = HADITHS.indexOf(h);
  const on = saved.includes(i);
  return (
    <View style={{ gap: 14 }}>
      {rtl() && h.ctx ? <Txt kind="small">{t(h.ctx)}</Txt> : null}
      {(arabic || rtl()) && <Arabic size={25} line={2} color={c.text}>{h.ar}</Arabic>}
      {!rtl() && (
        <View style={{ gap: 6 }}>
          {h.ctx ? <Txt kind="small">{h.ctx}</Txt> : null}
          <Txt size={18} selectable>{h.en}</Txt>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Txt kind="small" color={c.primary} style={{ flex: 1, fontFamily: F.strong }}>{hadithSource(h)}</Txt>
        <IconBtn icon="bookmark-simple" filled={on} color={on ? c.primary : c.soft} label={on ? t('Take out of saved') : t('Save this hadith')} onPress={() => patch('hadith', { saved: flip(saved, i) })} />
        <IconBtn icon={copied ? 'check' : 'copy'} color={copied ? c.primary : c.soft} label={t('Copy')} onPress={() => void copyText(hadithAsText(h)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })} />
        <IconBtn icon="share-network" color={c.soft} label={t('Share')} onPress={() => void shareText(hadithAsText(h))} style={{ marginEnd: -10 }} />
      </View>
    </View>
  );
}

type Tab = 'today' | 'all' | 'saved';

export function Hadith({ root }: { root?: boolean }) {
  const { c } = useTheme();
  const now = useNow();
  const adjust = useApp(hijriAdjust);
  const arabic = useApp((s) => s.hadith.arabic);
  const saved = useApp((s) => s.hadith.saved);
  const [tab, setTab] = useState<Tab>('today');
  const [words, setWords] = useState('');
  const [open, setOpen] = useState<HadithItem | null>(null);
  const clock = new Date();
  const day: Day = now?.day ?? { y: clock.getFullYear(), m: clock.getMonth() + 1, d: clock.getDate() };
  const list = useMemo(() => {
    const all = tab === 'saved' ? saved.map((i) => HADITHS[i]).filter(Boolean) : HADITHS;
    const q = words.trim();
    if (!q) return all;
    const plain = isArabic(q) ? skeleton : fold;
    return all.filter((h) => plain(`${t(h.title)} ${h.title} ${isArabic(q) ? h.ar : h.en} ${hadithSource(h)}`).includes(plain(q)));
  }, [tab, saved, words]);
  const another = () => {
    setOpen(dealHadith());
    patch('hadith', { turn: get().hadith.turn + 1 });
  };
  const tabs = (
    <Choice
      label={t('Hadith')} value={tab} onChange={setTab} style={{ marginTop: 6 }}
      options={[{ id: 'today', label: t('Today') }, { id: 'all', label: t('All {n}', { n: HADITHS.length }) }, { id: 'saved', label: t('Saved') }]}
    />
  );
  const arabicSwitch = rtl() ? undefined : <View style={!root && { marginEnd: 12 }}><Chip label="عربي" on={arabic} onPress={() => patch('hadith', { arabic: !arabic })} /></View>;
  return (
    <>
      {tab === 'today' ? (
        <Page root={root} title={t('Hadith')} right={arabicSwitch}>
          {tabs}
          <Wall height={170} style={styles.card}>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt kind="small" color={c.gold}>{t('Hadith of the day')}</Txt>
              <Txt kind="heading" size={23} accessibilityRole="header" color={c.onWall}>{t(hadithOn(day, adjust).title)}</Txt>
            </View>
            <Scene scene="hadith" width={88} edge />
          </Wall>
          <Card style={{ paddingBottom: 8 }}><HadithView h={hadithOn(day, adjust)} /></Card>
          <Btn kind="soft" icon="repeat" title={t('Another hadith')} onPress={another} style={{ marginTop: 14 }} />
          <EveryDay id="hadith" />
          <Section title={t('A hadith when the app opens')} foot={t('A different one each time. None comes twice before you have seen them all.')}>
            <OpeningChoice />
          </Section>
          <Section box title={t('The days before')}>
            {[1, 2, 3, 4, 5, 6].map((n) => {
              const d = addDays(day, -n);
              const h = hadithOn(d, adjust);
              return <Row key={dayKey(d)} first={n === 1} lead={<Leaf day={d} />} title={t(h.title)} hint={hadithWords(h)} lines={2} onPress={() => setOpen(h)} />;
            })}
          </Section>
          {!rtl() && <Note>{t('The English is written in simple words for this app. For rulings and deeper meaning, ask someone of knowledge.')}</Note>}
        </Page>
      ) : (
        <Page root={root} title={t('Hadith')} right={arabicSwitch} list={
          <FlatList
            data={list}
            keyExtractor={(h) => h.id}
            renderItem={({ item, index }) => <Box part={partOf(index, list.length)}><Row first={!index} title={t(item.title)} hint={hadithWords(item)} lines={2} onPress={() => setOpen(item)} /></Box>}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[column, { paddingHorizontal: 20, paddingBottom: 40 }]}
            ListHeaderComponent={<View style={{ paddingBottom: 16, gap: 12 }}>{tabs}<Search value={words} onChange={setWords} placeholder={t('Search the hadith')} /></View>}
            ListEmptyComponent={tab === 'saved' && !words ? <Empty icon="bookmark-simple">{t('Tap the bookmark under a hadith to keep it here.')}</Empty> : <Empty icon="magnifying-glass">{t('Nothing found. Try another word.')}</Empty>}
          />
        } />
      )}
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? t(open.title) : ''}>{open && <HadithView h={open} />}{open && tab === 'today' ? <Btn kind="soft" icon="repeat" title={t('Another hadith')} onPress={another} style={{ marginTop: 16 }} /> : null}</Sheet>
    </>
  );
}

const styles = StyleSheet.create({ card: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16, marginBottom: 14 } });

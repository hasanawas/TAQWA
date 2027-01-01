import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Lattice } from '../components/Lattice';
import { Scene } from '../components/Scene';
import { EveryDay } from '../components/EveryDay';
import { Icon } from '../components/Icon';
import { OpeningChoice } from '../components/Opening';
import { Arabic, Btn, Chip, IconBtn, Note, Page, Press, Search, Section, Sheet, Txt } from '../components/ui';
import { rtl, t } from '../i18n';
import { fold } from '../lib/cities.ts';
import { isArabic, skeleton } from '../lib/quran.ts';
import { addDays, dayKey, type Day } from '../lib/time.ts';
import { copyText, shareText } from '../native/share';
import { useNow } from '../state/clock';
import { dealHadith, hadithAsText, hadithOn, HADITHS, hadithSource, hadithWords, type HadithItem } from '../state/daily';
import { flip, get, hijriAdjust, patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { dayText } from './Reminders';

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
  const line = (h: HadithItem, top?: string) => (
    <Press onPress={() => setOpen(h)} style={[styles.item, { borderTopColor: c.line }]}>
      <View style={{ flex: 1, gap: 2 }}>
        {top ? <Txt kind="tiny">{top}</Txt> : null}
        <Txt kind="strong">{t(h.title)}</Txt>
        <Txt kind="small" numberOfLines={2}>{hadithWords(h)}</Txt>
      </View>
      <Icon name="caret-right" size={16} color={c.faint} />
    </Press>
  );
  const tabs = (
    <View style={styles.tabs}>
      <Chip label={t('Today')} on={tab === 'today'} onPress={() => setTab('today')} />
      <Chip label={t('All {n}', { n: HADITHS.length })} on={tab === 'all'} onPress={() => setTab('all')} />
      <Chip label={t('Saved')} icon="bookmark-simple" on={tab === 'saved'} onPress={() => setTab('saved')} />
    </View>
  );
  const arabicSwitch = rtl() ? undefined : <View style={!root && { marginEnd: 12 }}><Chip label="عربي" on={arabic} onPress={() => patch('hadith', { arabic: !arabic })} /></View>;
  return (
    <>
      {tab === 'today' ? (
        <Page root={root} title={t('Hadith')} right={arabicSwitch}>
          {tabs}
          <View style={[styles.card, { backgroundColor: c.wall }]}>
            <Lattice height={170} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt kind="small" color={c.gold}>{t('Hadith of the day')}</Txt>
              <Txt kind="heading" size={23} accessibilityRole="header" color={c.onWall}>{t(hadithOn(day, adjust).title)}</Txt>
            </View>
            <Scene scene="hadith" width={88} edge />
          </View>
          <HadithView h={hadithOn(day, adjust)} />
          <Btn kind="soft" icon="repeat" title={t('Another hadith')} onPress={another} style={{ marginTop: 16 }} />
          <EveryDay id="hadith" />
          <Section title={t('A hadith when the app opens')}>
            <Txt kind="small" style={{ marginBottom: 10 }}>{t('A different one each time. None comes twice before you have seen them all.')}</Txt>
            <OpeningChoice />
          </Section>
          <Section title={t('The days before')}>
            {[1, 2, 3, 4, 5, 6].map((n) => {
              const d = addDays(day, -n);
              return <View key={dayKey(d)}>{line(hadithOn(d, adjust), n === 1 ? t('Yesterday') : dayText(d))}</View>;
            })}
          </Section>
          {!rtl() && <Note>{t('The English is written in simple words for this app. For rulings and deeper meaning, ask someone of knowledge.')}</Note>}
        </Page>
      ) : (
        <Page root={root} title={t('Hadith')} right={arabicSwitch} list={
          <FlatList
            data={list}
            keyExtractor={(h) => h.id}
            renderItem={({ item }) => line(item)}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
            ListHeaderComponent={<View style={{ paddingBottom: 8 }}>{tabs}<View style={{ height: 14 }} /><Search value={words} onChange={setWords} placeholder={t('Search the hadith')} /></View>}
            ListEmptyComponent={<Txt kind="small" style={{ paddingVertical: 20 }}>{tab === 'saved' && !words ? t('Tap the bookmark under a hadith to keep it here.') : t('Nothing found. Try another word.')}</Txt>}
          />
        } />
      )}
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? t(open.title) : ''}>{open && <HadithView h={open} />}{open && tab === 'today' ? <Btn kind="soft" icon="repeat" title={t('Another hadith')} onPress={another} style={{ marginTop: 16 }} /> : null}</Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 24, padding: 20, marginTop: 16, marginBottom: 18, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: StyleSheet.hairlineWidth },
});

import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Icon } from '../components/Icon';
import { TimeButton } from '../components/time';
import { Arabic, Chip, IconBtn, Note, Page, Press, Row, Search, Section, Sheet, Toggle, Txt } from '../components/ui';
import { t } from '../i18n';
import { fold } from '../lib/cities.ts';
import { addDays, dayKey, type Day } from '../lib/time.ts';
import { copyText, shareText } from '../native/share';
import { askToNotify } from '../native/sync';
import { useNow } from '../state/clock';
import { hadithOn, hadithSource, HADITHS, type HadithItem } from '../state/daily';
import { editReminder, flip, hijriAdjust, patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { dayText } from './Reminders';

const asText = (h: HadithItem) => `${h.ctx ? `${h.ctx} ` : ''}${h.en}\n\n${h.ar}\n\n${hadithSource(h)}`;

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
      {arabic && <Arabic size={25} line={2} color={c.text}>{h.ar}</Arabic>}
      <View style={{ gap: 6 }}>
        {h.ctx ? <Txt kind="small">{t(h.ctx)}</Txt> : null}
        <Txt size={18} selectable>{t(h.en)}</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Txt kind="small" color={c.primary} style={{ flex: 1, fontFamily: F.strong }}>{hadithSource(h)}</Txt>
        <IconBtn icon="bookmark-simple" filled={on} color={on ? c.primary : c.soft} label={on ? t('Take out of saved') : t('Save this hadith')} onPress={() => patch('hadith', { saved: flip(saved, i) })} />
        <IconBtn icon={copied ? 'check' : 'copy'} color={copied ? c.primary : c.soft} label={t('Copy')} onPress={() => void copyText(asText(h)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })} />
        <IconBtn icon="share-network" color={c.soft} label={t('Share')} onPress={() => void shareText(asText(h))} style={{ marginRight: -10 }} />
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
    const q = fold(words.trim());
    return q ? all.filter((h) => fold(`${h.title} ${h.en} ${hadithSource(h)}`).includes(q)) : all;
  }, [tab, saved, words]);
  const line = (h: HadithItem, top?: string) => (
    <Press onPress={() => setOpen(h)} style={[styles.item, { borderTopColor: c.line }]}>
      <View style={{ flex: 1, gap: 2 }}>
        {top ? <Txt kind="tiny">{top}</Txt> : null}
        <Txt kind="strong">{t(h.title)}</Txt>
        <Txt kind="small" numberOfLines={2}>{t(h.en)}</Txt>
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
  const arabicSwitch = <View style={!root && { marginRight: 12 }}><Chip label="عربي" on={arabic} onPress={() => patch('hadith', { arabic: !arabic })} /></View>;
  return (
    <>
      {tab === 'today' ? (
        <Page root={root} title={t('Hadith')} right={arabicSwitch}>
          {tabs}
          <Txt kind="heading" accessibilityRole="header" style={{ marginTop: 22, marginBottom: 12 }}>{t(hadithOn(day, adjust).title)}</Txt>
          <HadithView h={hadithOn(day, adjust)} />
          <EveryDay />
          <Section title={t('The days before')}>
            {[1, 2, 3, 4, 5, 6].map((n) => {
              const d = addDays(day, -n);
              return <View key={dayKey(d)}>{line(hadithOn(d, adjust), n === 1 ? t('Yesterday') : dayText(d))}</View>;
            })}
          </Section>
          <Note>{t('The English is written in simple words for this app. For rulings and deeper meaning, ask someone of knowledge.')}</Note>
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
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? t(open.title) : ''}>{open && <HadithView h={open} />}</Sheet>
    </>
  );
}

/** The switch for getting it as a notification. */
function EveryDay() {
  const r = useApp((s) => s.reminders.find((x) => x.id === 'hadith'));
  if (!r) return null;
  return (
    <Section>
      <Row first icon="bell" title={t('Send it to me every day')} hint={r.on ? undefined : t('One notification a day, at the time you choose')} right={<Toggle label={t('Send it to me every day')} on={r.on} onChange={(on) => { editReminder('hadith', { on }); if (on) void askToNotify(); }} />} />
      {r.on && r.when.type === 'clock' && <Row first title={t('At')} right={<TimeButton title={t('Hadith of the day')} minutes={r.when.minutes} onChange={(minutes) => editReminder('hadith', { when: { type: 'clock', minutes } })} />} />}
    </Section>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, marginTop: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: StyleSheet.hairlineWidth },
});

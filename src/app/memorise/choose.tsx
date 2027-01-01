import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Arabic, Box, Choice, Divider, Empty, Page, partOf, Press, Search, Txt } from '../../components/ui';
import { count, rtl, t } from '../../i18n';
import { fold } from '../../lib/cities.ts';
import { bare } from '../../lib/quran.ts';
import { column } from '../../native/size';
import { knownIn } from '../../state/memorise';
import { meantBy, surahs } from '../../state/quran';
import { useApp } from '../../state/store';
import { useTheme } from '../../theme';

const plain = (s: string) => fold(s).replace(/[^\p{L}\d]/gu, '');

/** Which surah to learn. Most people begin with Al-Fatihah and then go on from the end of the Quran. */
export default function ChooseSurah() {
  const { c } = useTheme();
  const m = useApp((s) => s.memorise);
  const [order, setOrder] = useState<'end' | 'begin'>('end');
  const [words, setWords] = useState('');
  const list = useMemo(() => {
    const q = plain(words);
    const all = order === 'begin' ? surahs : [surahs[0], ...surahs.slice(1).reverse()];
    return q ? all.filter((s) => `${s.n}` === q || plain(`${s.en} ${t(s.en)} ${s.meaning} ${bare(s.ar)}`).includes(q)) : all;
  }, [order, words]);
  return (
    <Page title={t('Choose a surah')} list={
      <FlatList
        data={list}
        keyExtractor={(s) => String(s.n)}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        initialNumToRender={14}
        contentContainerStyle={[column, { paddingHorizontal: 20, paddingBottom: 32 }]}
        ListHeaderComponent={
          <View style={{ gap: 12, marginVertical: 10 }}>
            <Search value={words} onChange={setWords} placeholder={t('Name or number')} />
            <Choice label={t('Order')} options={[{ id: 'end', label: t('Short ones first') }, { id: 'begin', label: t('As in the Quran') }]} value={order} onChange={setOrder} />
          </View>
        }
        ListEmptyComponent={<Empty icon="magnifying-glass">{t('Nothing found. Try another word.')}</Empty>}
        renderItem={({ item: s, index }) => {
          const known = knownIn(m, s.n);
          return (
            <Box part={partOf(index, list.length)}>
              <Press feel="row" onPress={() => router.replace(`/memorise/surah?s=${s.n}`)} style={styles.line}>
                {index > 0 && <Divider start={58} />}
                <Txt kind="number" size={15} color={c.primary} style={{ minWidth: 32 }}>{String(s.n)}</Txt>
                <View style={{ flex: 1 }}>
                  <Txt kind="strong">{t(s.en)}</Txt>
                  <Txt kind="small">{known ? t('{n} of {all} ayahs', { n: known, all: s.count }) : [rtl() ? '' : meantBy(s), count(s.count, '{n} ayah', '{n} ayahs')].filter(Boolean).join('\u00a0· ')}</Txt>
                </View>
                {!rtl() && <Arabic font="arabicBold" size={21} line={1.5} color={c.primary}>{s.ar}</Arabic>}
              </Press>
            </Box>
          );
        }}
      />
    } />
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingHorizontal: 16, paddingVertical: 9 },
});
